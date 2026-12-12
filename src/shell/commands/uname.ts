import { getNode } from '../fs'
import { parseOptions, specFrom, tryHelp } from '../options'
import { isFile, type Command, type OptionDoc, type ShellState } from '../types'

// uname asks the kernel about itself. On real Linux the same answers can be
// read from files under /proc/sys/kernel, so that is where a seed filesystem
// puts them: `osrelease` (uname -r), `version` (uname -v) and `arch`
// (uname -m, a file the kernel has had since Linux 6.1). A system without
// those files answers like a fresh Ubuntu 24.04 install on a PC.

const DEFAULT_RELEASE = '6.8.0-31-generic'
const DEFAULT_VERSION = '#31-Ubuntu SMP PREEMPT_DYNAMIC Sat Apr 20 00:40:06 UTC 2024'
const MACHINE = 'x86_64'

function kernelFile(state: ShellState, name: string, fallback: string): string {
  const node = getNode(state.fs, `/proc/sys/kernel/${name}`)
  const text = node && isFile(node) ? node.content.trim() : ''
  return text === '' ? fallback : text
}

const UNAME_OPTIONS: OptionDoc[] = [
  { short: 'a', long: 'all', text: 'prints everything below, in this order, on one line' },
  { short: 's', long: 'kernel-name', text: 'prints the name of the kernel (Linux). This is what uname prints with no option' },
  { short: 'n', long: 'nodename', text: "prints the machine's network name, its hostname" },
  { short: 'r', long: 'kernel-release', text: 'prints the release of the kernel that is running, like 6.8.0-31-generic' },
  { short: 'v', long: 'kernel-version', text: 'prints the build number and date of the kernel' },
  { short: 'm', long: 'machine', text: 'prints the kind of processor the kernel was built for, like x86_64' },
  { short: 'p', long: 'processor', text: 'prints the processor type' },
  { short: 'i', long: 'hardware-platform', text: 'prints the hardware platform' },
  { short: 'o', long: 'operating-system', text: 'prints the name of the operating system (GNU/Linux)' },
]

export const uname: Command = {
  name: 'uname',
  summary: 'print information about the running kernel',
  options: UNAME_OPTIONS,
  usage: 'uname [-a] [-s] [-n] [-r] [-v] [-m] [-o]',
  example: { line: 'uname -r', does: 'Prints the release of the Linux kernel this machine is running.' },
  description:
    'Prints information about the kernel that is running. With no option it prints the kernel name, Linux. -r prints the kernel release, which is not the same number as the version of the distribution. -a prints everything on one line.',
  run: ({ args, state }) => {
    const opts = parseOptions('uname', args, specFrom(UNAME_OPTIONS))
    if (opts.error) return { stderr: opts.error, code: 1 }
    if (opts.operands.length > 0) {
      return { stderr: `uname: extra operand '${opts.operands[0]}'\n${tryHelp('uname')}`, code: 1 }
    }
    const all = opts.flags.has('a')
    const want = (flag: string) => all || opts.flags.has(flag)
    const parts: string[] = []
    if (want('s') || opts.flags.size === 0) parts.push('Linux')
    if (want('n')) parts.push(state.host)
    if (want('r')) parts.push(kernelFile(state, 'osrelease', DEFAULT_RELEASE))
    if (want('v')) parts.push(kernelFile(state, 'version', DEFAULT_VERSION))
    const machine = kernelFile(state, 'arch', MACHINE)
    if (want('m')) parts.push(machine)
    if (want('p')) parts.push(machine)
    if (want('i')) parts.push(machine)
    if (want('o')) parts.push('GNU/Linux')
    return { stdout: parts.join(' ') }
  },
}
