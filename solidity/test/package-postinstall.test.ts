import { spawnSync } from "child_process"
import fs from "fs"
import os from "os"
import path from "path"
import { expect } from "chai"

// The published package carries only the folders listed in `files`, so its
// `postinstall` also runs in a consumer's node_modules, where the patch
// scripts of this repository do not exist.
describe("package postinstall", () => {
  const solidityRoot = path.resolve(__dirname, "..")
  const manifest = JSON.parse(
    fs.readFileSync(path.join(solidityRoot, "package.json"), "utf8")
  )
  const { postinstall } = manifest.scripts as { postinstall: string }
  const patchScripts: string[] =
    postinstall.match(/scripts\/[\w.-]+\.sh/g) ?? []

  function runIn(directory: string) {
    return spawnSync("sh", ["-c", postinstall], {
      cwd: directory,
      encoding: "utf8",
    })
  }

  function withPackageCopy(test: (directory: string) => void) {
    const directory = fs.mkdtempSync(
      path.join(os.tmpdir(), "tbtc-v2-postinstall-")
    )
    try {
      fs.copyFileSync(
        path.join(solidityRoot, "package.json"),
        path.join(directory, "package.json")
      )
      test(directory)
    } finally {
      fs.rmSync(directory, { recursive: true, force: true })
    }
  }

  it("references patch scripts that exist in the repository", () => {
    expect(patchScripts).to.not.be.empty
    patchScripts.forEach((script) => {
      expect(fs.existsSync(path.join(solidityRoot, script)), script).to.be.true
    })
  })

  it("succeeds where the patch scripts are not installed", () => {
    withPackageCopy((directory) => {
      const result = runIn(directory)

      expect(result.status, result.stderr).to.equal(0)
    })
  })

  it("runs every patch script where they are installed", () => {
    withPackageCopy((directory) => {
      fs.mkdirSync(path.join(directory, "scripts"))
      patchScripts.forEach((script) => {
        fs.writeFileSync(
          path.join(directory, script),
          `echo ran >> "${path.join(directory, "ran.log")}"\n`
        )
      })

      const result = runIn(directory)

      expect(result.status, result.stderr).to.equal(0)
      expect(
        fs
          .readFileSync(path.join(directory, "ran.log"), "utf8")
          .trim()
          .split("\n")
      ).to.have.lengthOf(new Set(patchScripts).size)
    })
  })
})
