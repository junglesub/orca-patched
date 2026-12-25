// Put the official installer's orcad template into our packaged app.
//
// The template does not carry every file it needs: manifest.packagedCommonPaths points some of
// them at files of the app around it. Our patches change some of those app files (mobile-web
// bundles shared source), so any file our app lacks, or has with other bytes, is copied from the
// official app into the template instead. Binaries the template can only reference in the app
// (ripgrep, the browser) are copied over ours: upstream signs them, so our bytes differ.
//
// Usage (from inside the upstream checkout):
//   node ship-orcad-template.cjs <official resources dir> <our resources dir>
const { createHash } = require('node:crypto')
const { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { dirname, join, resolve } = require('node:path')

const [officialResources, resources] = process.argv.slice(2).map((dir) => resolve(dir))
if (!officialResources || !resources) {
  console.error('usage: ship-orcad-template.cjs <official resources dir> <our resources dir>')
  process.exit(2)
}

// Upstream's own check, which compares every checksum; the installer check only looks for files.
const { verifyPackagedOrcadTemplate } = require(
  resolve('config/scripts/orcad-distribution/template/verify-packaged-orcad-template.cjs')
)

const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')

const templateDir = join(resources, 'orcad-template')
rmSync(templateDir, { recursive: true, force: true })
cpSync(join(officialResources, 'orcad-template'), templateDir, { recursive: true })

const manifestPath = join(templateDir, 'orcad-template.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const shared = manifest.packagedCommonPaths ?? {}
let copied = 0
for (const [filename, resourcePath] of Object.entries(shared)) {
  const ours = join(resources, resourcePath)
  if (existsSync(ours) && sha256(ours) === manifest.commonSha256[filename]) {
    continue
  }
  const target = join(templateDir, filename)
  mkdirSync(dirname(target), { recursive: true })
  cpSync(join(officialResources, resourcePath), target)
  delete shared[filename]
  copied += 1
}
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`Copied ${copied} file(s) our app does not share into the template.`)

function useOfficialAppFile(resourcePath, expected) {
  const ours = join(resources, resourcePath)
  if (existsSync(ours) && sha256(ours) === expected) {
    return
  }
  mkdirSync(dirname(ours), { recursive: true })
  cpSync(join(officialResources, resourcePath), ours)
  console.log(`Using the official ${resourcePath}.`)
}

for (const target of Object.values(manifest.targets)) {
  if (target.packagedRipgrep) {
    // Listed in the target's files under its path in resources, e.g. ripgrep/win32-x64/rg.exe.
    const [rg, hash] = Object.entries(target.files).find(([name]) => name.startsWith('ripgrep/'))
    useOfficialAppFile(rg, hash)
  }
  if (target.packagedBrowser) {
    useOfficialAppFile(target.browserName, target.browserSha256)
  }
}

verifyPackagedOrcadTemplate(resources)
