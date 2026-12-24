"""Cut ANSUR II down to the columns the app needs: data/bodies.csv, in centimetres and kilograms. One body in five is held out for testing."""
import sys, numpy as np
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from common import load, ROOT
d = load(); d.insert(0, 'test', (np.random.default_rng(11).random(len(d)) < .2).astype(int))
d.round(1).to_csv(ROOT / 'data/bodies.csv', index=False); print(len(d), int(d.test.sum()), 'held out')
