# Mixed-shape pipelines (LxC): multiple components per line on some lines
# shape=LxC, components_per_loc between 1 and components count

# 3 components on 2 lines (2+1): ratio=1.5, shape_dim=2x2, symmetry=0.67, cv=0.33
cmd1 | cmd2 |
  cmd3

# 4 components on 2 lines (3+1): ratio=2, shape_dim=2x3, symmetry=0.5, cv=0.5
cmd1 | cmd2 | cmd3 |
  cmd4

# 4 components on 2 lines (2+2): ratio=2, shape_dim=2x2, symmetry=1, cv=0
cmd1 | cmd2 |
  cmd3 | cmd4

# 5 components on 2 lines (3+2): ratio=2.5, shape_dim=2x3, symmetry=0.8, cv=0.2
cmd1 | cmd2 | cmd3 |
  cmd4 | cmd5

# 4 components on 3 lines (2+1+1): ratio=1.33, shape_dim=3x2, symmetry=0.65, cv=0.35
cmd1 | cmd2 |
  cmd3 |
  cmd4

# 5 components on 3 lines (3+1+1): ratio=1.67, shape_dim=3x3, symmetry=0.43, cv=0.57
cmd1 | cmd2 | cmd3 |
  cmd4 |
  cmd5

# 6 components on 4 lines (3+1+1+1): ratio=1.5, shape_dim=4x3, symmetry=0.42, cv=0.58
cmd1 | cmd2 | cmd3 |
  cmd4 |
  cmd5 |
  cmd6
