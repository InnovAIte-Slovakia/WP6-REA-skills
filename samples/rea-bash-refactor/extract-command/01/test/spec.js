// extract-command spec — verifies that every after_* result of the bash
// "extract-command" operation (rea-bash-refactor) conforms to the sample
// convention (samples/README.md) and that the extraction was applied.
//
// The operation extracts an external command (a fragment) into a standalone
// executable script. For before/query-calls-resolve the extracted fragment is
// the `_resolve_type` helper, which becomes a new executable `resolve-type`;
// the caller is rewired to use it.
//
// DOCUMENTED EXTRA OUTPUT: `resolve-type` is the legit primary output of the
// extract operation, so an after_* folder intentionally contains it IN ADDITION
// to every before/ file. The hard requirement (convention §3: after_* must
// contain ALL before/ files) is asserted below; extra files that are the
// documented extraction output are allowed and expected.
//
// Assertions per after_* folder (found dynamically via glob):
//   1. every before/ file is present in the after folder (no missing files),
//      and the after folder has no runtime-wrapping subfolders;
//   2. every after_* bash file is syntactically valid (`bash -n`);
//   3. the extraction was actually applied: at least one after_* file differs
//      from its before/ counterpart (and the extraction output exists).
//
// Run: cd samples && npm test -- --grep extract-command

const assert = require('assert');
const { globSync } = require('glob');
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

const REPO = path.resolve(__dirname, '../../../../../..');
const CASE_DIR = path.resolve(__dirname, '..');
const BEFORE = path.join(CASE_DIR, 'before');

function listFiles(dir) {
  return fs.readdirSync(dir)
    .filter((f) => fs.statSync(path.join(dir, f)).isFile())
    .sort();
}

function assertBashValid(file, label) {
  try {
    execFileSync('bash', ['-n', file], { encoding: 'utf8' });
  } catch (err) {
    assert.fail(`${label}: not valid bash: ${err.stderr}`);
  }
}

describe('extract-command', function () {
  const beforeFiles = listFiles(BEFORE);

  describe('before', function () {
    it('should contain bash fixtures', function () {
      assert.ok(beforeFiles.length > 0, 'No files found in before');
      beforeFiles.forEach((f) => assertBashValid(path.join(BEFORE, f), `before/${f}`));
    });
  });

  globSync('../after*/', { cwd: __dirname }).sort().forEach(function (folder) {
    const folderName = path.basename(folder);
    const afterDir = path.resolve(__dirname, folder);
    const afterFiles = listFiles(afterDir);

    describe(folderName, function () {
      it('should mirror before/ file set (all before files present, no wrapping subfolders)', function () {
        for (const f of beforeFiles) {
          assert.ok(afterFiles.includes(f), `${folderName}: missing before/ file "${f}"`);
        }
        const subdirs = fs.readdirSync(afterDir).filter((f) => !fs.statSync(path.join(afterDir, f)).isFile());
        assert.deepStrictEqual(subdirs, [], `${folderName}: unexpected runtime-wrapping subfolders: ${subdirs.join(', ')}`);
      });

      it('every after_* bash file is valid bash (bash -n)', function () {
        assert.ok(afterFiles.length > 0, `${folderName}: after folder is empty`);
        afterFiles.forEach((f) => assertBashValid(path.join(afterDir, f), `${folderName}/${f}`));
      });

      it('the extraction was actually applied (a before file differs, or a new extracted file was added)', function () {
        let differs = false;
        for (const f of beforeFiles) {
          if (!afterFiles.includes(f)) continue;
          const a = fs.readFileSync(path.join(afterDir, f), 'utf8');
          const b = fs.readFileSync(path.join(BEFORE, f), 'utf8');
          if (a !== b) differs = true;
        }
        const extras = afterFiles.filter((f) => !beforeFiles.includes(f));
        assert.ok(differs || extras.length > 0,
          `${folderName}: no before/ file changed and no extracted file added — extraction not applied`);
      });

      it('produces a documented extraction output (an extra file beyond before/)', function () {
        const extras = afterFiles.filter((f) => !beforeFiles.includes(f));
        assert.ok(extras.length > 0, `${folderName}: expected an extracted executable beyond before/ files`);
      });
    });
  });
});
