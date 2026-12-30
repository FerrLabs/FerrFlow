import { registerHooks } from 'node:module';

const HAS_EXTENSION = /\.(ts|mjs|js|json)$/;

registerHooks({
  resolve(specifier, context, nextResolve) {
    const isOwnModule = !context.parentURL?.includes('/node_modules/');
    if (isOwnModule && specifier.startsWith('.') && !HAS_EXTENSION.test(specifier)) {
      return nextResolve(`${specifier}.ts`, context);
    }
    if (isOwnModule && specifier.endsWith('.json')) {
      return { ...nextResolve(specifier, context), importAttributes: { type: 'json' } };
    }
    return nextResolve(specifier, context);
  },
});
