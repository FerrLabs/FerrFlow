export interface VersionFormat {
  readonly id: string;
  readonly files: readonly string[];
}

export const VERSION_FORMATS: readonly VersionFormat[] = [
  { id: 'toml', files: ['Cargo.toml', 'pyproject.toml'] },
  { id: 'json', files: ['package.json', 'composer.json'] },
  { id: 'xml', files: ['pom.xml'] },
  { id: 'csproj', files: ['*.csproj'] },
  { id: 'gradle', files: ['build.gradle'] },
  { id: 'gomod', files: ['go.mod'] },
  { id: 'helm', files: ['Chart.yaml'] },
  { id: 'chartyaml', files: ['Chart.yaml'] },
  { id: 'pubspecyaml', files: ['pubspec.yaml'] },
  { id: 'galaxyyml', files: ['galaxy.yml'] },
  { id: 'mixexs', files: ['mix.exs'] },
  { id: 'gemspec', files: ['*.gemspec'] },
  { id: 'packageswift', files: ['Package.swift'] },
  { id: 'cabal', files: ['*.cabal'] },
  { id: 'cmake', files: ['CMakeLists.txt'] },
  { id: 'txt', files: ['VERSION'] },
];

export const VERSION_FORMAT_COUNT = VERSION_FORMATS.length;

export const VERSION_FILES: readonly string[] = [
  ...new Set(VERSION_FORMATS.flatMap((format) => format.files)),
];
