/** @type {Detox.DetoxConfig} */
module.exports = {
  testRunner: {
    args: {
      $0: 'jest',
      config: './e2e_test/detox/config/jest.config.js',
    },
    jest: {
      setupTimeout: 120000,
    },
  },
  apps: {
    'ios.debug': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Debug-iphonesimulator/mobileclient.app',
      build: 'xcodebuild -workspace ios/mobileclient.xcworkspace -scheme mobileclient -configuration Debug -sdk iphonesimulator -derivedDataPath ios/build',
    },
    'ios.release': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Release-iphonesimulator/mobileclient.app',
      build: 'xcodebuild -workspace ios/mobileclient.xcworkspace -scheme mobileclient -configuration Release -sdk iphonesimulator -derivedDataPath ios/build',
    },
  },
  devices: {
    'ios.simulator': {
      type: 'ios.simulator',
      device: {
        type: 'iPhone 15',
      },
    },
  },
  configurations: {
    'ios': {
      device: 'ios.simulator',
      app: 'ios.debug',
    },
    'ios.release': {
      device: 'ios.simulator',
      app: 'ios.release',
    },
  },
};