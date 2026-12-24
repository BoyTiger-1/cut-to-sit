"""A random few hundred bodies for the drape checks (kept out of the repository)."""
import json, sys, numpy as np
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from common import load, ROOT
d = load(); i = np.random.default_rng(7).choice(len(d), 400, replace=False)
json.dump(d.iloc[i].round(2).to_dict('records'), open(ROOT / 'data_raw/bodies.json', 'w'))
