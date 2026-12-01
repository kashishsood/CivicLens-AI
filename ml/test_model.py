from ultralytics import YOLO

model = YOLO('backend/models/best.pt')
print('Classes:', model.names)

results = model.predict('ml/test_photos', conf=0.25, save=True)
for r in results:
    found = [(model.names[int(b.cls)], round(float(b.conf), 2)) for b in r.boxes]
    print(r.path, '->', found if found else 'nothing detected')
    
for r in results:
    for b in r.boxes:
        print(model.names[int(b.cls)], [round(v, 2) for v in b.xywhn[0].tolist()])