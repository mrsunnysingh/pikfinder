# PikFinder motion library

Open /video-editor and select a design. Preview opens the HyperFrames player when available. The local canvas renderer is used for covers, fallback, the editing timeline and standard video exports. All 12 designs use original drawing code. The first four are free. A template appends three editable clips without clearing existing footage. Pro access uses the existing Creator Pro or admin status.

Use Export > Download project ZIP to get an editable HyperFrames index.html containing the motion titles in timeline order. It excludes non-template media, overlays, audio and fades. The ZIP references GSAP 3.13.0 on jsDelivr. Unzip it and run npx hyperframes preview or npx hyperframes render with network access. Standard browser video export includes all tracks.

The npm dev and build commands run scripts/videoPlayer.mjs to copy the official @hyperframes/player browser build, its runtime and GSAP locally using npm pack and tar. No remote user HTML is accepted. Registry failures leave the local renderer available. The editor does not require a HeyGen account or a paid AI key.

HyperFrames source and terms: https://github.com/heygen-com/hyperframes (Apache 2.0). See public/video-vendor/LICENSE-HyperFrames.txt. GSAP terms: https://gsap.com/standard-license/.
