import { lazy, Suspense, type ComponentProps } from 'react';
import type { RecentCommandItem } from './CommandCheatsheetRail';
import type { GuiMatrixView as GuiMatrixViewType } from '../modules/gui/GuiMatrixView';

const CmdMatrixView = lazy(() =>
  import('../modules/cmd/CmdMatrixView').then((m) => ({ default: m.CmdMatrixView })),
);
const GuiMatrixView = lazy(() =>
  import('../modules/gui/GuiMatrixView').then((m) => ({ default: m.GuiMatrixView })),
);

export function MatrixView(props: ComponentProps<typeof GuiMatrixViewType> & { recentCommands?: RecentCommandItem[] }) {
  if (props.commandOpen) {
    return (
      <Suspense fallback={<div className="flex-1 bg-[#000000]" />}>
        <CmdMatrixView
          templates={props.templates}
          activeTemplate={props.activeTemplate}
          cmdPreview={props.cmdPreview}
          cmdFlashCells={props.cmdFlashCells}
          externalFilter={props.externalFilter}
          externalJumpSku={props.externalJumpSku}
          recentCommands={props.recentCommands}
        />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={<div className="flex-1 bg-[#ffffff]" />}>
      <GuiMatrixView {...(({ recentCommands: _rc, ...rest }) => rest)(props)} />
    </Suspense>
  );
}
