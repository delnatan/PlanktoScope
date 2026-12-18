/* globals MediaMTXWebRTCReader */

import Zoomist from "zoomist"
import "zoomist/css"

import styles from "./Stream.module.css"
import "./reader.js"

import fullscreenIcon from "./fullscreen.svg"
import cameraIcon from "./camera.svg"

import { makeUrl, triggerDownload } from "../../helpers.js"

export default function Stream() {
  let zoomist_container
  let loader_container
  let stream_container

  // Create the element directly instead of with JSX: Solid clones JSX elements
  // from a <template>, and Safari plays such a video but never paints it.
  const video = document.createElement("video")
  video.className = styles.video
  video.muted = true
  video.autoplay = true
  video.playsInline = true
  video.disablePictureInPicture = true
  video.preload = "auto"
  video.addEventListener("loadedmetadata", onVideoLoad)

  // The dashboard shows the camera in portrait with ?rotate=-90. The rotation
  // is done here because Safari does not show video in a CSS-rotated iframe.
  // Only the video is rotated, so that zooming and dragging still work.
  const rotation = Number(
    new URL(document.location).searchParams.get("rotate") ?? 0,
  )
  const is_sideways = Math.abs(rotation % 180) === 90
  const frame = document.createElement("div")
  frame.append(video)

  function rotateVideo() {
    const { videoWidth, videoHeight } = video
    const ratio = videoHeight / videoWidth
    const width = `min(100vw, ${100 * ratio}vh)`
    const height = `min(100vh, ${100 / ratio}vw)`
    Object.assign(frame.style, {
      position: "relative",
      overflow: "hidden",
      width,
      height,
    })
    Object.assign(video.style, {
      position: "absolute",
      top: "50%",
      left: "50%",
      width: height,
      height: width,
      maxWidth: "none",
      maxHeight: "none",
      transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
    })
  }

  function onVideoLoad() {
    stream_container.style.display = "flex"
    loader_container.style.display = "none"
    if (is_sideways) rotateVideo()
    // Safari does not autoplay a hidden video and may leave it paused once it
    // becomes visible (e.g. in the dashboard iframe), so start it explicitly.
    video.play().catch((err) => {
      console.error("video playback error", err)
    })
    new Zoomist(zoomist_container, {
      slider: true,
      zoomer: true,
      maxScale: 4,
      zoomRatio: 0.1,
    })
  }

  const url = new URL(document.location)
  url.port = 8889
  url.pathname = "/cam/whep"
  url.search = ""
  const reader = new MediaMTXWebRTCReader({
    url,
    onError: (err) => {
      console.error("mediamtx error", err)
    },
    onTrack: (evt) => {
      console.debug("mediamtx track", evt)
      video.srcObject = evt.streams[0]
    },
    onDataChannel: (evt) => {
      evt.channel.binaryType = "arraybuffer"
      evt.channel.onmessage = (evt) => {
        console.log("data channel message", evt.data)
      }
    },
  })

  window.addEventListener("beforeunload", () => {
    reader?.close()
  })

  function fullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(console.error)
    } else {
      stream_container
        .requestFullscreen({ navigationUI: "hide" })
        .catch(console.error)
    }
  }

  return (
    <>
      <div ref={loader_container} class={styles.loader_container}>
        <span class={styles.loader} />
      </div>
      <div
        ref={stream_container}
        style={{ display: "none" }}
        class={styles.stream_container}
      >
        <div ref={zoomist_container} class="zoomist-container">
          <div class="zoomist-wrapper">
            <div class="zoomist-image">{frame}</div>
          </div>
          <button
            tooltip="Fullscreen"
            class={styles.button_fullscreen}
            onClick={fullscreen}
          >
            {fullscreenIcon}
          </button>
          <button
            tooltip="Take capture"
            class={styles.button_capture}
            onClick={takeImage}
          >
            {cameraIcon}
          </button>
        </div>
      </div>
    </>
  )
}

async function takeImage() {
  try {
    const res = await fetch(makeUrl("/api/capture"), {
      method: "POST",
    })
    const body = await res.json()
    triggerDownload(body.url_jpeg)
  } catch (err) {
    console.error(err)
  }
}
