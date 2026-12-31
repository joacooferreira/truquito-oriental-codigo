# Tira con la cara neutra de cada personaje, en el orden de src/pjs.js
import cv2,numpy as np,re
ks=re.findall(r"'(\w+)'",re.search(r'PJS = \[(.*?)\]',open('./src/pjs.js').read())[1])
im=[cv2.resize(cv2.imread(f'./taller/arte/{k}.png',-1)[:,:336],(168,189),interpolation=cv2.INTER_AREA) for k in ks]
cv2.imwrite('./public/pjs/caras19.webp',np.hstack(im),[cv2.IMWRITE_WEBP_QUALITY,84]);print(ks)
