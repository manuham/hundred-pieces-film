"""Keeps the graphics card calm while a film is drawn: aims at 50 percent, stops at 6 seconds over 70 percent or at 80 degrees."""
import subprocess, threading, time

AIM, LIMIT, SECONDS, HOT = 50, 70, 6, 80


class Control:
    """Only arithmetic: one reading a second in, the pause after each picture (or a reason to stop) out."""
    def __init__(self):
        self.rest, self.high, self.top, self.stop = 0.25, 0, {"load": 0, "temp": 0, "watt": 0.0}, None

    def reading(self, load, temp, watt):
        self.top = {"load": max(self.top["load"], load), "temp": max(self.top["temp"], temp), "watt": max(self.top["watt"], watt)}
        self.high = self.high + 1 if load > LIMIT else 0
        if self.high >= SECONDS:
            self.stop = f"the card was over {LIMIT} percent for {SECONDS} seconds"
        if temp >= HOT:
            self.stop = f"the card reached {temp} degrees"
        self.rest *= 2 if load > LIMIT else 1.25 if load > AIM + 5 else 0.9 if load < AIM - 5 else 1
        self.rest = min(3.0, max(0.005, self.rest))


class Card:
    """Reads the real card once a second in the background. Call wait() after every picture."""
    def __init__(self):
        self.control, self.seen = Control(), time.time()
        self.reader = subprocess.Popen(["nvidia-smi", "--query-gpu=utilization.gpu,temperature.gpu,power.draw", "--format=csv,noheader,nounits", "-l", "1"],
                                       stdout=subprocess.PIPE, text=True)
        threading.Thread(target=self.read, daemon=True).start()

    def read(self):
        for line in self.reader.stdout:
            try:
                load, temp, watt = line.split(",")
                self.control.reading(int(load), int(temp), float(watt)); self.seen = time.time()
            except ValueError:
                pass   # a line without numbers counts as no reading

    def wait(self):
        time.sleep(self.control.rest)
        if time.time() - self.seen > 10:
            self.control.stop = "the card gives no readings"
        if self.control.stop:
            raise SystemExit("STOPPED: " + self.control.stop)

    def close(self):
        self.reader.kill()
        return self.control.top
