export function nicknameEditState(input: string, currentName: string) {
  const value = input.trim().normalize('NFC');
  const length = [...value].length;
  let error: string | undefined;
  if (length < 2) error = '닉네임을 2자 이상 입력해 주세요.';
  else if (length > 12) error = '닉네임을 12자 이하로 입력해 주세요.';
  else if (/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(value)) error = '닉네임은 한 줄로 입력해 주세요.';
  return error ? { value, canSave: false, error } : { value, canSave: value !== currentName };
}
