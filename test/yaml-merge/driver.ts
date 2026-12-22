import { driver } from '@smartlyio/oats';
import * as process from 'process';

process.chdir(__dirname);

driver.generate({
  generatedValueClassFile: './tmp/types.generated.ts',
  generatedServerFile: './tmp/server.generated.ts',
  openapiFilePath: './api.yml',
  resolve: driver.compose(driver.generateFile(), driver.localResolve)
});
