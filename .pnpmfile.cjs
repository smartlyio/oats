module.exports = {
  hooks: {
    readPackage(pkg) {
      const needsTypeScriptApi = pkg.name.startsWith('@typescript-eslint/') || pkg.name === 'ts-api-utils';

      // The linter needs TypeScript 6's JavaScript API alongside the TypeScript 7 compiler.
      if (needsTypeScriptApi && pkg.peerDependencies?.typescript) {
        delete pkg.peerDependencies.typescript;
        pkg.dependencies = { ...pkg.dependencies, typescript: 'npm:@typescript/typescript6@6.0.2' };
      }

      return pkg;
    }
  }
};
