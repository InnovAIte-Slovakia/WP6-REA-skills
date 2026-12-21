# Pipeline symmetry samples
# symmetry=1.0 means perfectly uniform distribution of components across lines
# symmetry<1.0 means uneven distribution (some lines have more components than others)
# cv=0 means no variance, cv>0 means increasing variance

# --- symmetry=1, cv=0 (perfect: 1 line, all components together) ---
# shape=1xC, shape_dim=1x3
cmd1 | cmd2 | cmd3

# shape=1xC, shape_dim=1x5
cmd1 | cmd2 | cmd3 | cmd4 | cmd5

# --- symmetry=1, cv=0 (perfect: 1 component per line) ---
# shape=Lx1, shape_dim=3x1
cmd1 |
  cmd2 |
  cmd3

# shape=Lx1, shape_dim=5x1
cmd1 |
  cmd2 |
  cmd3 |
  cmd4 |
  cmd5

# --- symmetry=1, cv=0 (perfect: equal groups, LxC) ---
# shape=LxC, shape_dim=2x2  →  2 lines × 2 components each
cmd1 | cmd2 |
  cmd3 | cmd4

# shape=LxC, shape_dim=3x2  →  3 lines × 2 components each
cmd1 | cmd2 |
  cmd3 | cmd4 |
  cmd5 | cmd6

# shape=LxC, shape_dim=2x3  →  2 lines × 3 components each
cmd1 | cmd2 | cmd3 |
  cmd4 | cmd5 | cmd6

# --- symmetry~0.8, cv~0.2 (near-symmetric: one line slightly off) ---
# shape=LxC, shape_dim=2x3  →  3+2=5 components, max=3
# expected: symmetry=0.8, cv=0.2
cmd1 | cmd2 | cmd3 |
  cmd4 | cmd5

# shape=LxC, shape_dim=3x3  →  3+3+2=8 components
# expected: symmetry=0.82, cv=0.18
cmd1 | cmd2 | cmd3 |
  cmd4 | cmd5 | cmd6 |
  cmd7 | cmd8

# --- symmetry~0.5, cv~0.5 (asymmetric: heavy front load) ---
# shape=LxC, shape_dim=2x3  →  3+1=4 components
# expected: symmetry=0.5, cv=0.5
cmd1 | cmd2 | cmd3 |
  cmd4

# shape=LxC, shape_dim=3x3  →  3+1+1=5 components
# expected: symmetry~0.43, cv~0.57
cmd1 | cmd2 | cmd3 |
  cmd4 |
  cmd5

# --- symmetry=0.33 (heavily asymmetric: all on first line but one trailing) ---
# shape=LxC, shape_dim=2x5  →  5+1=6 components
# expected: symmetry=0.33, cv=0.67
cmd1 | cmd2 | cmd3 | cmd4 | cmd5 |
  cmd6
