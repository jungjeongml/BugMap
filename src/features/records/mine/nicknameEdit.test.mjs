import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nicknameEditState } from './nicknameEdit.ts';

test('recognizes a nickname unchanged after whitespace and Korean normalization', () => {
  assert.deepEqual(nicknameEditState(`  ${'숲길'.normalize('NFD')}  `, '숲길'), {
    value: '숲길', canSave: false,
  });
});

test('accepts a case change and validates code-point length and control characters', () => {
  assert.deepEqual(nicknameEditState('  Forest  ', 'forest'), { value: 'Forest', canSave: true });
  assert.equal(nicknameEditState('🐞길', '숲길').canSave, true);
  assert.equal(nicknameEditState('🐞', '숲길').error, '닉네임을 2자 이상 입력해 주세요.');
  assert.equal(nicknameEditState('나'.repeat(13), '숲길').error, '닉네임을 12자 이하로 입력해 주세요.');
  assert.equal(nicknameEditState('숲\n길', '숲길').error, '닉네임은 한 줄로 입력해 주세요.');
});
