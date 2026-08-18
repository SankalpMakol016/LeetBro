import * as assert from 'assert';
import * as vscode from 'vscode';

const EXTENSION_ID = 'leetbro.leetbro';

const REQUIRED_COMMANDS = [
  'leetbro.signIn',
  'leetbro.signOut',
  'leetbro.pickProblem',
  'leetbro.refreshProblems',
  'leetbro.runTests',
  'leetbro.submitSolution',
  'leetbro.openDescription',
  'leetbro.openProblem',
];

suite('LeetBro extension', () => {
  test('activates without throwing', async () => {
    const ext = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(ext, 'extension should be installed in the test host');
    await ext?.activate();
    assert.strictEqual(ext?.isActive, true, 'extension should be active after activation');
  });

  test('registers all core commands', async () => {
    const commands = await vscode.commands.getCommands(true);
    for (const id of REQUIRED_COMMANDS) {
      assert.ok(commands.includes(id), `expected command "${id}" to be registered`);
    }
  });

  test('activates idempotently', async () => {
    const ext = vscode.extensions.getExtension(EXTENSION_ID);
    await ext?.activate();
    await ext?.activate();
    assert.strictEqual(ext?.isActive, true);
  });
});