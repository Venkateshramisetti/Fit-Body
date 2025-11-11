/*
 * CRACO configuration to address webpack-dev-server deprecation warnings.
 * Removes deprecated devServer hooks and uses `setupMiddlewares` instead.
 */

module.exports = {
  devServer: (devServerConfig) => {
    // Ensure deprecated hooks are not present
    delete devServerConfig.onBeforeSetupMiddleware;
    delete devServerConfig.onAfterSetupMiddleware;

    // Define setupMiddlewares to preserve extensibility without deprecation warnings
    devServerConfig.setupMiddlewares = (middlewares) => {
      // Place for future custom middlewares if needed
      return middlewares;
    };

    return devServerConfig;
  },
};