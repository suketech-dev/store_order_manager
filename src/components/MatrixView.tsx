import type { ComponentProps } from 'react';
import { CmdMatrixView } from '../modules/cmd/CmdMatrixView';
import { GuiMatrixView } from '../modules/gui/GuiMatrixView';

export function MatrixView(props: ComponentProps<typeof GuiMatrixView>) {
  if (props.commandOpen) {
    return (
      <CmdMatrixView
        templates={props.templates}
        activeTemplate={props.activeTemplate}
        cmdPreview={props.cmdPreview}
        cmdFlashCells={props.cmdFlashCells}
        externalFilter={props.externalFilter}
        externalJumpSku={props.externalJumpSku}
      />
    );
  }
  return <GuiMatrixView {...props} />;
}
