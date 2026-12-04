import { ITerminalOptions, Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { bridge } from './bridge';
const fitAddon = new FitAddon();

/**
 * xterm 终端
 *
 * @see https://github.com/xtermjs/xterm.js
 */
export class XTerm extends Terminal {
	constructor(options?: ITerminalOptions) {
		super(
			Object.assign(
				{
					cursorBlink: true,
					convertEol: true,
					fontFamily: "Consolas, 'Courier New', monospace",
					fontSize: 12,
					theme: { background: '#32302F' },
					rows: 40
				},
				options
			)
		);

		/** 载入窗口尺寸自适应插件 */
		this.loadAddon(fitAddon);
		this.onKey((key) => {
			const e = key.domEvent;
			/** 复制选中内容：xterm 选区不是 DOM 选区，webContents.copy() 取不到文本，
			 *  必须用 getSelection() 取选中文本后写剪贴板（Ctrl+C / macOS Cmd+C） */
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
				const selection = this.getSelection();
				if (selection) {
					bridge.clipboard.writeText(selection);
				}
				e.preventDefault();
			}
		});

		window.onresize = () => {
			this.fit();
		};
	}

	fit() {
		try {
			fitAddon.fit();
		} catch {}
		// const dimensions = fitAddon.proposeDimensions();
		// if (dimensions?.cols && dimensions?.rows) {
		//     this.resize?.(dimensions.cols, dimensions.rows);
		// }
	}

	write(data: string) {
		super.write(data);
		/** 内容写入时，定时自适应界面 */
		this.fit();
	}

	writeln(data: string | Uint8Array, callback?: () => void): void {
		super.writeln(data, callback);
		/** 内容写入时，定时自适应界面 */
		this.fit();
	}

	override clear(): void {
		super.clear();
	}
}
