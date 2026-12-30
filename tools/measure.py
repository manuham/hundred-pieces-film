"""Measures a finished film, so the PC does not have to: measure.py film.mp4 > report.json"""
import json, re, subprocess, sys
film = sys.argv[1]
sh = lambda *c: subprocess.run(c, capture_output=True, text=True, check=True)
s = json.loads(sh("ffprobe", "-v", "error", "-count_packets", "-show_entries", "stream=codec_type,width,height,nb_read_packets", "-of", "json", film).stdout)["streams"]
pic = next(x for x in s if x["codec_type"] == "video")
err = sh("ffmpeg", "-hide_banner", "-nostats", "-i", film, "-vf", "scale=640:-1,blackdetect=d=0.5,freezedetect=n=0.0005:d=3", "-af", "ebur128", "-f", "null", "-").stderr
print(json.dumps({"width": pic["width"], "height": pic["height"], "frames": int(pic["nb_read_packets"]), "streams": len(s),
                  "black": re.findall(r"black_start:([\d.]+)", err), "still": re.findall(r"freeze_start: ([\d.]+)", err), "lufs": float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])}))
