# Space station setup

<img src="stations.jpg" alt="Two space stations built with this setup, one above the other" width="700">

A setup for building a film-quality 3D space station in code, in the browser. It is not tied to any model: you need an agent that can run commands and look at pictures.

`example` and `example-2` are two finished stations built with it.

## Before you start

1. Install [Google Chrome](https://www.google.com/chrome/), [Python](https://www.python.org/downloads/) 3.8 or newer and [ffmpeg](https://ffmpeg.org/download.html).
2. Download this repository (green **Code** button, **Download ZIP**) and unpack it.

## Get the same station

The example folders hold all the data: every size, part, material, camera and light. You get the same station, not a similar one.

Open the folder in your agent and paste this:

```
Make the space station film from this folder. The finished station is in example: it has all the sizes, parts, materials, cameras and light. Do not change or simplify it, and ignore TASK.md for this job.
1. Run: python3 studio.py shot 2 6.5 10 13.5 18 --scene example
   Open the five pictures in out/ and check that the station and the Earth are there.
2. Run in the background, it is long: python3 studio.py video out/film.mp4 --scene example
3. When it ends, check that out/film.mp4 is 20 seconds long and tell me where it is.
4. Run: python3 studio.py view --scene example
   so that I can turn the station with the mouse.
```

For the second station, write `example-2` instead of `example`.

You can also run these commands yourself, without an agent. In the `view` window: drag to look around, scroll to zoom, space to return to the film.

## Let your model build it from zero

Every model builds it a little differently, so here you get your own station, not a copy of the examples.

1. Delete `example` and `example-2`, so that the model cannot copy them.
2. Save the reference film as `reference/ref.mp4` (make the `reference` folder). We used [this one](https://video.twimg.com/amplify_video/2138750626322423808/vid/avc1/1920x1080/nGgqSjOONLGCLd_5.mp4).
3. Open the folder in your agent. If your model has an effort or thinking setting, set it to high.
4. Paste this:

   ```
   Read TASK.md and AGENTS.md in this folder and do the task completely, following those rules.
   Work only inside this folder. Do not download or install anything, do not use the web, do not start other agents.
   Keep the scene to about 1 second per frame at --ss 1, and do not write frame sequences to disk.
   Run commands that may take longer than 100 seconds in the background.
   Finish with out/film.mp4, then look at frames taken from the finished scene once more.
   ```

5. Wait. It builds, looks at its own frames, compares them with the reference, and fixes what is worse. The film appears in `out/film.mp4`.

## Your own film

Put any other H.264 video at `reference/ref.mp4` and do the same. Hard objects such as machines, buildings and ships suit this method best.

## Why not just a prompt

A prompt says what you want. It does not let the model see what it made. This setup does:

- `TASK.md` is the task.
- `AGENTS.md` is how to work: when to look, what makes a picture look real, and the rule that it must list and fix its five worst mistakes three times before it may say "done".
- `studio.py` is its eyes: it splits the reference into shots, puts the model's frame under the reference frame, measures light and detail, and finds flicker.
- `kit/`, `lib/`, `assets/` are a light and lens kit, the 3D libraries and the Earth maps.

Tested on a Mac. Not tested on Windows or Linux yet.

## Credits

Earth and cloud maps: NASA, see `assets/CREDITS.md`. Libraries: three.js, postprocessing, n8ao, three-mesh-bvh, three-bvh-csg, each with its own licence in `lib/`.
