# PikVideo

Route /video-editor uses the existing React app and Creator Pro plan. No new package or DNS configuration. Files are local unless you use stock search or explicitly send a brief or audio for AI. The draft button stores one project with media in IndexedDB on the current browser and origin. Delete the draft before sharing a device.

## Editing

Import local clips and photos, or choose a stock video with appropriate licensing. If a provider blocks browser downloads, download the source manually and import it. Click a clip to edit, drag the playback slider and split. Use the arrows to reorder. Add text or a still overlay to a clip, a looping audio track across the edit and a project logo with Pro. The Script panel makes one animated title per line. This is not generative video footage.

## Exports and limits

40 clips, 10 minutes maximum per export. MediaRecorder runs in real time in a visible foreground tab. Source audio and uploaded audio are mixed with Web Audio. Container, codec, bitrate and maximum resolution depend on the browser. Smaller file uses a lower target bitrate, which does not guarantee a smaller result. The editor has one sequential visual track, clip overlays and one soundtrack. Save before leaving. Avoid very large media on mobile.

## Optional AI

Add PIKFINDER_AI_KEY to the Vercel server environment and redeploy when paid API access is ready. The existing creator endpoint handles the script task and the whisper-1 transcription task. They share the existing 10 requests per account and 200 per site per UTC day. Keep secrets off the client. Silence cutting uses a local energy threshold and does not understand speech. Captions and silence cuts require locally decodable audio, a selection up to 60 seconds and a source under 100 MB. Photos use the existing local background removal model. Video frame segmentation is not included.

## Manual checklist

- Import one photo and two short videos with audio. Seek, split, reorder, change speed, undo and play from the start.
- Add a soundtrack and still overlay, switch aspect ratios and reopen a saved draft. Delete the draft afterwards.
- Compare free and Pro exports on desktop and mobile. Check file playback, audio sync, transition timing, duration and actual exported dimensions.
- With the AI key absent, check the disabled notice. When activated, check captions on a short spoken clip, correct the text and check the script feature. Verify the free account is denied.
