cd /home/claude/video
O=/home/claude/mrnr1983/disrupthings-web/assets/trailer
for l in es en pt ru; do
ffmpeg -y -loglevel error -i tr_$l.mp4 -i musica.wav -map 0:v -map 1:a -vf scale=720:-2 -c:v libx264 -crf 30 -maxrate 1300k -bufsize 2600k -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart $O/$l.mp4
ffmpeg -y -loglevel error -ss 28 -i tr_$l.mp4 -frames:v 1 -vf scale=720:-2 -q:v 78 $O/$l.webp
done
ls -lh $O
ffmpeg -y -loglevel error -ss 4.8 -i $O/es.mp4 -frames:v 1 w1.png; ffmpeg -y -loglevel error -ss 6.4 -i $O/es.mp4 -frames:v 1 w2.png
ffmpeg -y -loglevel error -i w1.png -i w2.png -filter_complex hstack w.png
