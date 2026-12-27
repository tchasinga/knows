const {
  withDangerousMod,
  withProjectBuildGradle,
} = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

const MAVEN_CENTRAL_MIRROR =
  "https://maven-central.storage-download.googleapis.com/maven2/";

function listPackageDirs(projectRoot) {
  const nodeModules = path.join(projectRoot, "node_modules");
  if (!fs.existsSync(nodeModules)) {
    return [];
  }

  const dirs = [];
  for (const entry of fs.readdirSync(nodeModules)) {
    if (entry.startsWith(".")) {
      continue;
    }

    if (entry.startsWith("@")) {
      const scopeDir = path.join(nodeModules, entry);
      for (const scoped of fs.readdirSync(scopeDir)) {
        dirs.push({
          dir: path.join(scopeDir, scoped),
          relative: `../node_modules/${entry}/${scoped}`,
        });
      }
      continue;
    }

    dirs.push({
      dir: path.join(nodeModules, entry),
      relative: `../node_modules/${entry}`,
    });
  }

  return dirs;
}

function collectLocalPublications(projectRoot) {
  const publications = [];

  for (const pkg of listPackageDirs(projectRoot)) {
    const configPath = path.join(pkg.dir, "expo-module.config.json");
    const repoPath = path.join(pkg.dir, "local-maven-repo");
    if (!fs.existsSync(configPath) || !fs.existsSync(repoPath)) {
      continue;
    }

    let config;
    try {
      config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    } catch {
      continue;
    }

    const publication = config?.android?.publication;
    if (
      !publication ||
      publication.repository !== "local-maven-repo" ||
      !publication.groupId ||
      !publication.artifactId
    ) {
      continue;
    }

    publications.push({
      repo: `${pkg.relative}/local-maven-repo`,
      groupId: publication.groupId,
      artifactId: publication.artifactId,
    });
  }

  return publications.sort((a, b) => a.repo.localeCompare(b.repo));
}

function exclusiveRepoBlock(repoUrl, groupId, artifactId) {
  return [
    "    exclusiveContent {",
    "      forRepository {",
    `        maven { url "${repoUrl}" }`,
    "      }",
    "      filter {",
    `        includeModule "${groupId}", "${artifactId}"`,
    "      }",
    "    }",
  ].join("\n");
}

function insertRepos(contents, publications) {
  if (contents.includes('includeModule "com.github.Dimezis", "BlurView"')) {
    return contents;
  }

  const block = [
    "    // Keep Expo prebuilt AARs on package-local Maven repos.",
    "    // Maven Central does not host these artifacts, and a 429 there aborts Gradle.",
    ...publications.map((publication) =>
      exclusiveRepoBlock(
        `$rootDir/${publication.repo}`,
        publication.groupId,
        publication.artifactId,
      ),
    ),
    exclusiveRepoBlock(
      "https://www.jitpack.io",
      "com.github.Dimezis",
      "BlurView",
    ),
  ].join("\n");

  return contents
    .replace(/(allprojects\s*\{\s*repositories\s*\{)/, `$1\n${block}`)
    .replace(
      /mavenCentral\(\)/g,
      `maven { url "${MAVEN_CENTRAL_MIRROR}" }`,
    );
}

function patchIncludedPluginRepositories(projectRoot) {
  const settingsFiles = [
    "node_modules/@react-native/gradle-plugin/settings.gradle.kts",
    "node_modules/expo-modules-autolinking/android/expo-gradle-plugin/settings.gradle.kts",
  ];

  for (const relative of settingsFiles) {
    const file = path.join(projectRoot, relative);
    if (!fs.existsSync(file)) {
      continue;
    }

    const original = fs.readFileSync(file, "utf8");
    const patched = original.replace(
      /mavenCentral\(\)\s*google\(\)\s*gradlePluginPortal\(\)/,
      `gradlePluginPortal()\n    google()\n    maven { url = uri("${MAVEN_CENTRAL_MIRROR}") }`,
    );

    if (patched !== original) {
      fs.writeFileSync(file, patched);
    }
  }
}

function withAndroidMavenRepos(config) {
  config = withProjectBuildGradle(config, (config) => {
    if (config.modResults.language !== "groovy") {
      return config;
    }

    const publications = collectLocalPublications(config.modRequest.projectRoot);
    console.log(
      `[withAndroidMavenRepos] exclusive local Maven repos: ${publications.length}`,
    );
    config.modResults.contents = insertRepos(
      config.modResults.contents,
      publications,
    );
    return config;
  });

  return withDangerousMod(config, [
    "android",
    (config) => {
      patchIncludedPluginRepositories(config.modRequest.projectRoot);
      return config;
    },
  ]);
}

module.exports = withAndroidMavenRepos;
