// Google Play gets neither SDK; RuStore always has statistics, and ads once they are turned on.
const rustore = process.env.EXPO_PUBLIC_STORE === 'rustore';
const ads = rustore && process.env.EXPO_PUBLIC_ADS === 'on';
const off = { platforms: { android: null, ios: null } };

module.exports = {
  dependencies: {
    ...(ads ? {} : { 'yandex-mobile-ads': off }),
    ...(rustore ? {} : { '@appmetrica/react-native-analytics': off }),
  },
};
