# Pictures of the exercises and dishes

The pictures in `apps/mobile/assets/exercises` and `dishes` are 3D renders. Everything in them is described
here in code: positions, equipment, camera, plates and ingredients. You only need this folder to change one.

```bash
git clone --depth 1 https://github.com/makehumancommunity/makehuman ~/makehuman   # the body (CC0)
python3.13 -m venv ~/render && ~/render/bin/pip install bpy numpy                  # Blender
export MAKEHUMAN=~/makehuman

~/render/bin/python scripts/pictures/exercises.py /tmp/renders squat pushup   # or no name: all, about 30 minutes
~/render/bin/python scripts/pictures/dishes.py /tmp/renders loubia            # or no name: all
node --import tsx scripts/pictures/pack.mjs /tmp/renders                      # writes the app's pictures
```

- `body.py` bends an anatomical body with real joints. `dress.py` has the muscle map and the clothes.
- `exercises.py` has the positions, in metres: `x` forward, `y` to the left, `z` up.
- `dishes.py` shows only what the name of the dish says, plus herbs, spices, salad and vegetables. Never add
  nuts, cheese, sesame, bread or another common allergen that the dish does not have.
- Every exercise needs an entry in `MOVES` (`packages/core/src/moves.ts`) for its muscles and its pace.

Blender (GPL) is a tool to make the pictures. It is not part of the app, and neither is this folder.
