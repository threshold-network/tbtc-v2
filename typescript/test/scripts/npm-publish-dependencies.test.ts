import { expect } from "chai"
import { readFileSync } from "fs"
import { join } from "path"

// The SDK publish job (.github/workflows/npm-typescript.yml) builds the
// package it publishes. Its TypeChain inputs include artifacts that only the
// pinned @keep-network/tbtc-v2 release ships, so the job has to build against
// that pin instead of resolving a newer `development` build.
describe("SDK publish dependencies", () => {
  const manifest = JSON.parse(
    readFileSync(join(process.cwd(), "package.json"), "utf8")
  )
  const publishWorkflow = readFileSync(
    join(process.cwd(), "../.github/workflows/npm-typescript.yml"),
    "utf8"
  )

  it("pins @keep-network/tbtc-v2 to an exact version", () => {
    expect(manifest.dependencies["@keep-network/tbtc-v2"]).to.match(
      /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/
    )
  })

  it("publishes without resolving @keep-network/tbtc-v2 again", () => {
    // `yarn up` resolves the `latest` tag when no tag is given, so no command
    // may name the package at all. Comments are free to mention it.
    const commands = publishWorkflow
      .split("\n")
      .filter((line) => !line.trimStart().startsWith("#"))
      .join("\n")
    expect(commands).to.not.include("@keep-network/tbtc-v2")
  })
})
