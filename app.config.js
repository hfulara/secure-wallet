module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    unlimitedAccountOwnerUids:
      process.env.EXPO_UNLIMITED_ACCOUNT_UIDS ||
      process.env.EXPO_PUBLIC_UNLIMITED_ACCOUNT_UIDS ||
      '',
  },
});
