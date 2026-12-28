"use server";

// Server action mutasi memberships/invitations (schema public) dgn cek permission
// + hierarchy (canAssignRole). Pakai createClient() (server user client, RLS).

import { createClient } from "@/lib/supabase/server";
import { resolveTenantAuthorityFull } from "@/lib/billing/tenant-auth";
import { PERMISSIONS } from "@/modules/rbac/shared";
import { hasPermission, canAssignRole } from "@/modules/rbac/shared";
import { membershipRepository } from "@/supabase/repositories/memberships";
import { roleRepository } from "@/supabase/repositories/roles";
import { invitationRepository } from "@/supabase/repositories/invitations";
import { recordAuditLog } from "@/lib/audit";

type Result = { error?: string };

async function resolveAuthority(tenantId: string) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, authority: null as null | Awaited<ReturnType<typeof resolveTenantAuthorityFull>> };
  const authority = await resolveTenantAuthorityFull(supabase, user.id, tenantId);
  return { supabase, user, authority };
}

/** Ubah role seorang member. Wajib members.manage dan role target
 * harus memiliki permission yang seluruhnya ada pada actor. */
export async function changeMemberRoleAction(
  tenantId: string,
  membershipId: string,
  newRoleId: string
): Promise<Result> {
  try {
    const { supabase, user, authority } = await resolveAuthority(tenantId);
    if (!supabase || !authority || !user) return { error: "Tidak terautentikasi." };
    if (!hasPermission(authority.permissions, PERMISSIONS.membersManage)) {
      return { error: "Akses ditolak: butuh permission members.manage." };
    }

    const { data: targetMembership } = await (await membershipRepository(supabase))
      .query()
      .select("id, user_id, role_id, tenant_id, roles(name, hierarchy_level, role_permissions(permissions(name)))")
      .eq("id", membershipId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (!targetMembership) return { error: "Anggota tidak ditemukan." };

    if (targetMembership.user_id === user.id) {
      return { error: "Anda tidak dapat mengubah peran akun Anda sendiri." };
    }

    const targetRole = (targetMembership as any).roles;
    const existingTargetPermissions = ((targetRole?.role_permissions ?? []) as any[])
      .map((rp: any) => rp?.permissions?.name)
      .filter((name: any): name is string => typeof name === "string");

    if (!authority.isSuperadmin) {
      const actorHierarchy = authority.hierarchy ?? 0;
      const targetHierarchy = Number(targetRole?.hierarchy_level ?? 0);
      if (targetHierarchy >= actorHierarchy) {
        return { error: "Tidak boleh mengubah peran anggota dengan hierarki setara atau lebih tinggi." };
      }
      if (!canAssignRole(authority.permissions, existingTargetPermissions)) {
        return { error: "Tidak boleh mengubah peran anggota yang memiliki izin di luar otoritas Anda." };
      }
    }

    const { data: role } = await (await roleRepository(supabase))
      .query()
      .select("id, name, hierarchy_level, role_permissions(permissions(name))")
      .eq("id", newRoleId)
      .maybeSingle();
    if (!role) return { error: "Role tidak valid." };

    const targetPermissions = ((role as any).role_permissions ?? [])
      .map((rp: any) => rp?.permissions?.name)
      .filter((name: any): name is string => typeof name === "string");

    if (!canAssignRole(authority.permissions, targetPermissions)) {
      return { error: "Tidak boleh menetapkan role yang memerlukan permission di luar otoritas Anda." };
    }

    if (!authority.isSuperadmin && Number((role as any).hierarchy_level ?? 0) > (authority.hierarchy ?? 0)) {
      return { error: "Tidak boleh menetapkan role dengan hierarki lebih tinggi dari Anda." };
    }

    const { error } = await (await membershipRepository(supabase))
      .query()
      .update({ role_id: newRoleId })
      .eq("id", membershipId)
      .eq("tenant_id", tenantId);
    if (error) return { error: error.message };

    recordAuditLog({
      tenantId,
      userId: user.id,
      action: "MEMBER_ROLE_CHANGED",
      entity: "membership",
      entityId: membershipId,
      payloadChanges: { new_role_id: newRoleId, new_role_name: (role as any)?.name }
    }).catch(console.error);

    return {};
  } catch (e: any) {
    return { error: e?.message || "Gagal mengubah role." };
  }
}

/** Hapus member. Wajib members.remove. */
export async function removeMemberAction(
  tenantId: string,
  membershipId: string
): Promise<Result> {
  try {
    const { supabase, user, authority } = await resolveAuthority(tenantId);
    if (!supabase || !authority || !user) return { error: "Tidak terautentikasi." };
    if (!hasPermission(authority.permissions, PERMISSIONS.membersRemove)) {
      return { error: "Akses ditolak: butuh permission members.remove." };
    }

    const { supabaseAdmin } = await import("@/lib/api/supabase-server");
    const { data: targetMembership } = await (await membershipRepository(supabase))
      .query()
      .select("id, user_id, role_id, tenant_id, roles(name, hierarchy_level, role_permissions(permissions(name)))")
      .eq("id", membershipId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (!targetMembership) return { error: "Anggota tidak ditemukan." };

    if (targetMembership.user_id === user.id) {
      return { error: "Anda tidak dapat menghapus keanggotaan Anda sendiri. Gunakan fitur keluar sekolah." };
    }

    const targetRole = (targetMembership as any).roles;
    const targetPermissions = ((targetRole?.role_permissions ?? []) as any[])
      .map((rp: any) => rp?.permissions?.name)
      .filter((name: any): name is string => typeof name === "string");

    if (!authority.isSuperadmin) {
      const actorHierarchy = authority.hierarchy ?? 0;
      const targetHierarchy = Number(targetRole?.hierarchy_level ?? 0);
      if (targetHierarchy >= actorHierarchy) {
        return { error: "Tidak boleh menghapus anggota dengan hierarki setara atau lebih tinggi." };
      }
      if (!canAssignRole(authority.permissions, targetPermissions)) {
        return { error: "Tidak boleh menghapus anggota yang memiliki izin di luar otoritas Anda." };
      }
    }

    if (String(targetRole?.name || "").toLowerCase() === "owner") {
      const { count: ownerCount } = await supabaseAdmin
        .from("memberships")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId)
        .eq("role_id", targetMembership.role_id);
      if ((ownerCount ?? 0) <= 1) {
        return { error: "Pemilik (Owner) terakhir tidak dapat dihapus." };
      }
    }

    const { error } = await (await membershipRepository(supabase))
      .query()
      .delete()
      .eq("id", membershipId)
      .eq("tenant_id", tenantId);
    if (error) return { error: error.message };

    recordAuditLog({
      tenantId,
      userId: user.id,
      action: "MEMBER_REMOVED",
      entity: "membership",
      entityId: membershipId
    }).catch(console.error);

    return {};
  } catch (e: any) {
    return { error: e?.message || "Gagal menghapus anggota." };
  }
}

/** Batalkan undangan. Wajib members.invite. */
export async function cancelInvitationAction(
  tenantId: string,
  inviteId: string
): Promise<Result> {
  try {
    const { supabase, user, authority } = await resolveAuthority(tenantId);
    if (!supabase || !authority || !user) return { error: "Tidak terautentikasi." };
    if (!hasPermission(authority.permissions, PERMISSIONS.membersInvite)) {
      return { error: "Akses ditolak: butuh permission members.invite." };
    }

    const { error } = await (await invitationRepository(supabase))
      .query()
      .delete()
      .eq("id", inviteId)
      .eq("tenant_id", tenantId);
    if (error) return { error: error.message };

    recordAuditLog({
      tenantId,
      userId: user.id,
      action: "INVITATION_CANCELLED",
      entity: "invitation",
      entityId: inviteId
    }).catch(console.error);

    return {};
  } catch (e: any) {
    return { error: e?.message || "Gagal membatalkan undangan." };
  }
}

/** Fetch organization members safely bypassing browser RLS issues */
export async function getOrganizationMembersAction(tenantId: string) {
  try {
    const { supabase, user, authority } = await resolveAuthority(tenantId);
    if (!supabase || !user || !authority) return { members: [] };
    if (!authority.isSuperadmin && !authority.roleName) return { members: [] };

    const { supabaseAdmin } = await import("@/lib/api/supabase-server");

    const { data: rawMemberships, error } = await supabaseAdmin
      .from("memberships")
      .select("id, user_id, created_at, role_id, roles(id, name, hierarchy_level, role_permissions(permissions(name)))")
      .eq("tenant_id", tenantId);

    if (error || !rawMemberships) return { members: [] };

    const userIds = Array.from(
      new Set(rawMemberships.map((m: any) => m.user_id).filter((id: any): id is string => typeof id === "string"))
    );

    const { data: profs } = userIds.length
      ? await supabaseAdmin.from("profiles").select("id, full_name, avatar").in("id", userIds)
      : { data: [] };

    const profMap = new Map((profs || []).map((p: any) => [p.id, p]));

    const authUserMap = new Map<string, any>();
    try {
      const fetched = await Promise.all(
        userIds.map(async (id) => {
          const { data } = await supabaseAdmin.auth.admin.getUserById(id);
          return data?.user ?? null;
        })
      );
      fetched.forEach((u) => {
        if (u?.id) authUserMap.set(u.id, u);
      });
    } catch (authErr) {
      console.warn("Notice fetching auth users:", authErr);
    }

    const members = rawMemberships.map((m: any) => {
      const prof = profMap.get(m.user_id);
      const authUser = authUserMap.get(m.user_id);
      const fullName =
        prof?.full_name ||
        authUser?.user_metadata?.full_name ||
        authUser?.user_metadata?.name ||
        (authUser?.email ? authUser.email.split("@")[0] : "Workspace Member");
      const email = prof?.email || authUser?.email || "";

      const permissions = ((m.roles?.role_permissions as any[]) ?? [])
        .map((rp: any) => rp?.permissions?.name)
        .filter((name: any): name is string => typeof name === "string");

      return {
        id: m.id,
        userId: m.user_id,
        name: fullName,
        email,
        avatarUrl: prof?.avatar || null,
        roleId: m.role_id,
        roleName: m.roles?.name || "Member",
        rolePermissions: permissions
      };
    });

    return { members };
  } catch (err) {
    console.error("Error pada getOrganizationMembersAction:", err);
    return { members: [] };
  }
}

/** Dapatkan tautan undangan bergabung untuk dibagikan secara manual */
export async function getInvitationLinkAction(
  tenantId: string,
  inviteId: string
): Promise<{ joinLink?: string; error?: string }> {
  try {
    const { supabase, user, authority } = await resolveAuthority(tenantId);
    if (!supabase || !authority || !user) return { error: "Tidak terautentikasi." };
    if (!hasPermission(authority.permissions, PERMISSIONS.membersInvite)) {
      return { error: "Akses ditolak: butuh permission members.invite." };
    }

    const { supabaseAdmin } = await import("@/lib/api/supabase-server");
    const { data: invite } = await supabaseAdmin
      .from("invitations")
      .select("id, email, tenant_id, role_id, roles(name), tenants(name)")
      .eq("id", inviteId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (!invite) return { error: "Undangan tidak ditemukan." };

    const orgName = (invite.tenants as any)?.name || "Sekolah";
    const roleName = (invite.roles as any)?.name || "Member";
    const { signInviteToken } = await import("@/lib/invite/token");
    const token = signInviteToken(invite.id, invite.email, orgName, roleName);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const joinLink = `${appUrl}/join?token=${token}`;

    return { joinLink };
  } catch (e: any) {
    return { error: e?.message || "Gagal membuat tautan undangan." };
  }
}

/** Regenerate / perbarui kode undangan sekolah (slug tenant). Wajib permission members.invite atau organization.update. */
export async function regenerateInviteCodeAction(
  tenantId: string
): Promise<{ success?: boolean; newSlug?: string; error?: string }> {
  try {
    const { supabase, user, authority } = await resolveAuthority(tenantId);
    if (!supabase || !authority || !user) return { error: "Tidak terautentikasi." };
    if (
      !hasPermission(authority.permissions, PERMISSIONS.membersInvite) &&
      !hasPermission(authority.permissions, PERMISSIONS.organizationUpdate)
    ) {
      return { error: "Akses ditolak: Anda tidak memiliki izin untuk memperbarui kode undangan." };
    }

    const { supabaseAdmin } = await import("@/lib/api/supabase-server");
    const { tenantRepository } = await import("@/supabase/repositories/tenants");
    const tenantRepo = await tenantRepository(supabaseAdmin);

    const { data: tenant } = await tenantRepo
      .query()
      .select("id, name, slug")
      .eq("id", tenantId)
      .single();

    if (!tenant) return { error: "Sekolah tidak ditemukan." };

    // Buat kode undangan / slug acak yang kuat namun ringkas (8 karakter aman tanpa karakter membingungkan)
    const { randomBytes } = await import("crypto");
    const alphabet = "23456789abcdefghjkmnpqrstuvwxyz";

    let newSlug = "";
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 10) {
      attempts++;
      const bytes = randomBytes(8);
      newSlug = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");

      const { data: existing } = await tenantRepo
        .query()
        .select("id")
        .eq("slug", newSlug)
        .maybeSingle();

      if (!existing) {
        isUnique = true;
      }
    }

    if (!isUnique) {
      return { error: "Gagal membuat kode undangan unik. Silakan coba lagi." };
    }

    const { error: updateError } = await tenantRepo
      .query()
      .update({ slug: newSlug })
      .eq("id", tenantId);

    if (updateError) return { error: updateError.message || "Gagal memperbarui kode undangan." };

    recordAuditLog({
      tenantId,
      userId: user.id,
      action: "INVITE_CODE_REGENERATED",
      entity: "tenant",
      entityId: tenantId,
      payloadChanges: { old_slug: tenant.slug, new_slug: newSlug }
    }).catch(console.error);

    return { success: true, newSlug };
  } catch (e: any) {
    return { error: e?.message || "Gagal memperbarui kode undangan." };
  }
}
