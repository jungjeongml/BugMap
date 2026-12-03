import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

const editorKey = 'bugmapNicknameEditor';

export function useNicknameEditorHistory(cancel: () => void, requestRunning: { current: boolean }) {
  const pushed = useRef(false);
  const leaving = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const history = window.history;
    const previous = { ...history.state };
    delete previous[editorKey];
    const editorState = { ...previous, [editorKey]: true };
    if (!history.state?.[editorKey]) history.pushState(editorState, '');
    pushed.current = true;

    function back() {
      if (history.state?.[editorKey]) return;
      if (requestRunning.current) {
        history.pushState(editorState, '');
        return;
      }
      cancel();
    }
    window.addEventListener('popstate', back);
    return () => {
      window.removeEventListener('popstate', back);
      if (!leaving.current && history.state?.[editorKey]) history.replaceState(previous, '');
      pushed.current = false;
    };
  }, [cancel, requestRunning]);

  return useCallback(() => {
    if (Platform.OS !== 'web' || !pushed.current || !window.history.state?.[editorKey]) return;
    leaving.current = true;
    window.history.back();
  }, []);
}
