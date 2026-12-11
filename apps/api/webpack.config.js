const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');

/**
 * Load every npm package from node_modules at runtime and bundle only our own
 * code: relative imports plus workspace libraries (@org/*), which ship as
 * TypeScript source. Runs after NxAppWebpackPlugin so it wins.
 */
class ExternalizeNodeModulesPlugin {
  apply(compiler) {
    compiler.options.externals = [
      ({ request }, callback) => {
        // Only bare package specifiers (e.g. 'express', '@mastra/core/agent') are external.
        const isPackage = !!request && /^(@[\w-][\w.-]*\/)?[\w-][\w.-]*(\/[^:\\]*)?$/.test(request);
        const bundle = !isPackage || request.startsWith('@org/');
        return bundle ? callback() : callback(null, `commonjs ${request}`);
      },
    ];
  }
}

module.exports = {
  output: {
    path: join(__dirname, 'dist'),
    clean: true,
    ...(process.env.NODE_ENV !== 'production' && {
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    }),
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: ['./src/assets'],
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: false,
      sourceMap: true,
    }),
    new ExternalizeNodeModulesPlugin(),
  ],
};
