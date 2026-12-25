import { useState } from 'react';
import { useLog } from '../../store/log.ts';

// The log as it was when the sheet opened: what arrives from the other phone never changes a form that is being filled in.
export const useLogOnce = () => useState(() => useLog.getState().data)[0];
