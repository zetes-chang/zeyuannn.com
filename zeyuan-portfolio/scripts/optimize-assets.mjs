#!/usr/bin/env node

import { spawnSync } from 'node:child_process'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import sharp from 'sharp'

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg'])
const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.m4v'])

const formatBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const walkFiles = async (rootDir) => {
  const output = []
  const stack = [rootDir]

  while (stack.length > 0) {
    const current = stack.pop()
    const entries = await fs.readdir(current, { withFileTypes: true })

    for (const entry of entries) {
      const absolutePath = path.join(current, entry.name)
      if (entry.isDirectory()) {
        stack.push(absolutePath)
        continue
      }
      if (entry.isFile()) output.push(absolutePath)
    }
  }

  return output
}

const needsRefresh = async (sourcePath, outputPath) => {
  try {
    const [sourceStats, outputStats] = await Promise.all([fs.stat(sourcePath), fs.stat(outputPath)])
    return sourceStats.mtimeMs > outputStats.mtimeMs
  } catch {
    return true
  }
}

const toWebpPath = (filePath) => filePath.replace(/\.(png|jpe?g)$/i, '.webp')
const toWebmPath = (filePath) => filePath.replace(/\.(mp4|mov|m4v)$/i, '.webm')

const safeStat = async (filePath) => {
  try {
    return await fs.stat(filePath)
  } catch (error) {
    if (error?.code === 'ENOENT') return null
    throw error
  }
}

const optimizeImages = async (files) => {
  let converted = 0
  let skipped = 0
  let bytesBefore = 0
  let bytesAfter = 0

  for (const filePath of files) {
    const extension = path.extname(filePath).toLowerCase()
    if (!IMAGE_EXTENSIONS.has(extension)) continue

    const sourceStats = await safeStat(filePath)
    if (!sourceStats) {
      skipped += 1
      continue
    }

    const webpPath = toWebpPath(filePath)
    const shouldConvert = await needsRefresh(filePath, webpPath)
    if (!shouldConvert) {
      skipped += 1
      continue
    }

    bytesBefore += sourceStats.size

    try {
      await sharp(filePath).rotate().webp({ quality: 78, effort: 4 }).toFile(webpPath)
    } catch (error) {
      if (error?.code === 'ENOENT') {
        skipped += 1
        continue
      }
      throw error
    }
    const targetStats = await safeStat(webpPath)
    if (!targetStats) {
      skipped += 1
      continue
    }
    bytesAfter += targetStats.size
    converted += 1
  }

  return { converted, skipped, bytesBefore, bytesAfter }
}

const ffmpegAvailable = () => {
  const result = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' })
  return result.status === 0
}

const optimizeVideos = async (files) => {
  const candidates = files.filter((filePath) =>
    VIDEO_EXTENSIONS.has(path.extname(filePath).toLowerCase())
  )

  if (candidates.length === 0) {
    return { converted: 0, skipped: 0, unavailable: false }
  }

  if (!ffmpegAvailable()) {
    return { converted: 0, skipped: candidates.length, unavailable: true }
  }

  let converted = 0
  let skipped = 0

  for (const filePath of candidates) {
    const sourceStats = await safeStat(filePath)
    if (!sourceStats) {
      skipped += 1
      continue
    }

    const webmPath = toWebmPath(filePath)
    const shouldConvert = await needsRefresh(filePath, webmPath)
    if (!shouldConvert) {
      skipped += 1
      continue
    }

    const result = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        filePath,
        '-c:v',
        'libvpx-vp9',
        '-b:v',
        '0',
        '-crf',
        '36',
        '-deadline',
        'good',
        '-c:a',
        'libopus',
        '-b:a',
        '96k',
        webmPath,
      ],
      { stdio: 'ignore' }
    )

    if (result.status === 0) {
      converted += 1
    } else {
      skipped += 1
    }
  }

  return { converted, skipped, unavailable: false }
}

const main = async () => {
  const startedAt = Date.now()
  const targetArg = process.argv[2] || 'dist'
  const targetDir = path.resolve(process.cwd(), targetArg)

  try {
    const stat = await fs.stat(targetDir)
    if (!stat.isDirectory()) {
      console.log(`[optimize-assets] Target is not a directory: ${targetDir}`)
      process.exit(0)
    }
  } catch {
    console.log(`[optimize-assets] Skip: directory does not exist (${targetDir})`)
    process.exit(0)
  }

  const files = await walkFiles(targetDir)
  const imageSummary = await optimizeImages(files)
  const videoSummary = await optimizeVideos(files)

  const elapsedMs = Date.now() - startedAt
  const imageDelta = imageSummary.bytesBefore - imageSummary.bytesAfter

  console.log(
    `[optimize-assets] Images converted: ${imageSummary.converted}, skipped: ${imageSummary.skipped}`
  )
  console.log(
    `[optimize-assets] Image bytes: ${formatBytes(imageSummary.bytesBefore)} -> ${formatBytes(
      imageSummary.bytesAfter
    )} (saved ${formatBytes(Math.max(imageDelta, 0))})`
  )
  console.log(
    `[optimize-assets] Videos converted: ${videoSummary.converted}, skipped: ${videoSummary.skipped}`
  )
  if (videoSummary.unavailable) {
    console.log('[optimize-assets] ffmpeg not found, skipped video transcoding')
  }
  console.log(`[optimize-assets] Done in ${(elapsedMs / 1000).toFixed(2)}s`)
}

main().catch((error) => {
  console.error('[optimize-assets] Failed:', error)
  process.exit(1)
})
