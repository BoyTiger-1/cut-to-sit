"""Load ANSUR II and turn it into the body numbers the app uses, in centimetres."""
import pandas as pd
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
RAW = {  # app name: ANSUR II column
 'stature': 'stature', 'waist': 'waistcircumference', 'hip': 'buttockcircumference', 'thigh': 'thighcircumference', 'lowThigh': 'lowerthighcircumference', 'calf': 'calfcircumference', 'ankle': 'anklecircumference',
 'hipBreadthSit': 'hipbreadthsitting', 'thighClear': 'thighclearance', 'buttockKnee': 'buttockkneelength', 'kneeHeight': 'kneeheightsitting',
 'hipBreadth': 'hipbreadth', 'buttockDepth': 'buttockdepth', 'waistBreadth': 'waistbreadth', 'waistDepth': 'waistdepth', 'crotchLoop': 'crotchlengthomphalion', 'crotchBack': 'crotchlengthposterioromphalion'}
def load():
    out = []
    for s in ('MALE', 'FEMALE'):
        r = pd.read_csv(ROOT / f'data_raw/ansur/ANSUR_II_{s}_Public.csv', encoding='latin1')
        d = pd.DataFrame({k: r[v] / 10 for k, v in RAW.items()})
        d['rise'] = (r.waistheightomphalion - r.crotchheight) / 10
        d['buttockUp'] = (r.buttockheight - r.crotchheight) / 10
        d['hipJointUp'] = (r.trochanterionheight - r.crotchheight) / 10
        d['sitRise'] = (r.sittingheight - r.stature + r.waistheightomphalion) / 10  # seat to waist, sitting: worked out from three standing and sitting heights
        d['weight'] = r.weightkg / 10
        d['sex'] = s[0]; out.append(d)
    return pd.concat(out, ignore_index=True)
