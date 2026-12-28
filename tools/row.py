"""python tools/row.py <folder> <out.png> <height> <name> ...: pictures side by side, to look at them"""
import sys; from PIL import Image
d, out, h, *N = sys.argv[1:]; h = int(h); I = [Image.open(f'{d}/{n}.png').convert('RGB') for n in N]; I = [i.crop((0, 0, i.width, min(i.height, i.width * 2))) for i in I]; I = [i.resize((round(i.width * h / i.height), h)) for i in I]
s = Image.new('RGB', (sum(i.width + 10 for i in I), h), '#a55'); x = 0
for i in I: s.paste(i, (x, 0)); x += i.width + 10
s.save(out); print(s.size)
