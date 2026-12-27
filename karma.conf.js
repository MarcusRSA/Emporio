// Headless runner for CI/containers: npm test
module.exports = (config) => {
  config.set({
    frameworks: ['jasmine', '@angular-devkit/build-angular'],
    plugins: ['karma-jasmine', 'karma-chrome-launcher', '@angular-devkit/build-angular/plugins/karma'].map(require),
    reporters: ['progress'],
    browsers: ['Headless'],
    customLaunchers: { Headless: { base: 'ChromeHeadless', flags: ['--no-sandbox'] } },
    singleRun: true,
  });
};
