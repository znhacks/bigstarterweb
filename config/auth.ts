export const AUTH_FEATURES = {
  enablePassword: true,
  enablePasswordlessOtp: true,
  enableMagicLink: true,
  enableGoogle: false,
  enableGithub: false,
  enablePasskey: false,
  enablePasswordReset: true,
  enableSignup: true
};

export const hasSocialAuth =
  AUTH_FEATURES.enableGoogle || AUTH_FEATURES.enableGithub || AUTH_FEATURES.enablePasskey;
