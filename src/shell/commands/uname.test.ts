import { describe, expect, it } from 'vitest'

import { ALL_COMMANDS } from './index'
import { createShellState, runCommand } from '../engine'
import { explainMistake } from '../explain'
import { dir, file } from '../types'

// uname as GNU coreutils prints it (checked against the uname(1) manual page
// and Ubuntu 24.04's output format). The kernel's release and build line come
// from /proc/sys/kernel, where real Linux keeps them too.

const ALL = { commands: ALL_COMMANDS }

function machine(host = 'web-01') {
  return createShellState({
    host,
    seedFs: dir({
      home: dir({ pip: dir({}) }),
      proc: dir({
        sys: dir({
          kernel: dir({
            osrelease: file('6.1.0-18-amd64'),
            version: file('#1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01)'),
          }),
        }),
      }),
    }),
  })
}

const out = (line: string, state = machine()) => runCommand(state, line, ALL)

describe('uname', () => {
  it('prints the kernel name with no option, and with -s', () => {
    expect(out('uname').stdout).toBe('Linux')
    expect(out('uname -s').stdout).toBe('Linux')
    expect(out('uname').code).toBe(0)
  })

  it('-r prints the kernel release and -v its build line, from /proc/sys/kernel', () => {
    expect(out('uname -r').stdout).toBe('6.1.0-18-amd64')
    expect(out('uname --kernel-release').stdout).toBe('6.1.0-18-amd64')
    expect(out('uname -v').stdout).toBe('#1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01)')
  })

  it('-n prints the hostname, -m the machine and -o the operating system', () => {
    expect(out('uname -n').stdout).toBe('web-01')
    expect(out('uname -m').stdout).toBe('x86_64')
    expect(out('uname -o').stdout).toBe('GNU/Linux')
  })

  it('-m reads the processor kind from /proc/sys/kernel/arch, so a seed can be an ARM machine', () => {
    const arm = createShellState({
      seedFs: dir({ proc: dir({ sys: dir({ kernel: dir({ arch: file('aarch64') }) }) }) }),
      host: 'cloud-vm-07',
    })
    const run = (line: string) => runCommand(arm, line, { commands: ['uname'] }).stdout
    expect(run('uname -m')).toBe('aarch64')
    expect(run('uname -p')).toBe('aarch64')
    expect(run('uname -i')).toBe('aarch64')
    expect(run('uname -a')).toBe(
      'Linux cloud-vm-07 6.8.0-31-generic #31-Ubuntu SMP PREEMPT_DYNAMIC Sat Apr 20 00:40:06 UTC 2024 aarch64 aarch64 aarch64 GNU/Linux',
    )
  })

  it('prints several facts in the fixed order, whatever order the options come in', () => {
    expect(out('uname -r -s').stdout).toBe('Linux 6.1.0-18-amd64')
    expect(out('uname -rs').stdout).toBe('Linux 6.1.0-18-amd64')
    expect(out('uname -mn').stdout).toBe('web-01 x86_64')
  })

  it('-a prints everything on one line', () => {
    expect(out('uname -a').stdout).toBe(
      'Linux web-01 6.1.0-18-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01) x86_64 x86_64 x86_64 GNU/Linux',
    )
    expect(out('uname --all').stdout).toBe(out('uname -a').stdout)
  })

  it('answers like a fresh Ubuntu 24.04 install when the system has no /proc files', () => {
    const plain = createShellState({ seedFs: dir({ home: dir({ pip: dir({}) }) }) })
    expect(out('uname -r', plain).stdout).toBe('6.8.0-31-generic')
    expect(out('uname -v', plain).stdout).toBe('#31-Ubuntu SMP PREEMPT_DYNAMIC Sat Apr 20 00:40:06 UTC 2024')
    expect(out('uname -n', plain).stdout).toBe('island')
  })

  it('refuses an extra word and an unknown option, as GNU uname does', () => {
    const extra = out('uname release')
    expect(extra.code).toBe(1)
    expect(extra.stderr).toBe("uname: extra operand 'release'\nTry 'uname --help' for more information.")
    const bad = out('uname -z')
    expect(bad.code).toBe(1)
    expect(bad.stderr).toBe("uname: invalid option -- 'z'\nTry 'uname --help' for more information.")
  })

  it('changes nothing', () => {
    const before = machine()
    const after = out('uname -a', before).state
    expect(after.fs).toEqual(before.fs)
    expect(after.cwd).toBe(before.cwd)
  })

  it('is locked where a level does not unlock it', () => {
    const result = runCommand(machine(), 'uname -r', { commands: ['ls'] })
    expect(result.code).toBe(127)
    expect(result.stderr).toBe('bash: uname: command not found')
  })
})

describe('Pip on package managers', () => {
  const ask = (line: string) => {
    const before = machine()
    const result = runCommand(before, line, { commands: ['cat', 'ls', 'uname'] })
    return explainMistake(line, result, before, { unlocked: ['cat', 'ls', 'uname'], world: 1 })
  }

  it('says which family a package manager belongs to, and that this machine does not have it', () => {
    expect(ask('apt')).toBe(
      'apt is the package manager of the Debian family (Debian, Ubuntu, Linux Mint). It is a real program, but this machine does not have it: each family of distros has its own.',
    )
    expect(ask('dnf install htop')).toContain('the Red Hat family (Fedora, RHEL, Rocky)')
    expect(ask('pacman')).toContain('the Arch family (Arch, Manjaro)')
    expect(ask('zypper')).toContain('the SUSE family (openSUSE)')
    expect(ask('apk')).toContain('Alpine Linux')
  })

  it('never says a package manager does not exist on Linux', () => {
    for (const name of ['apt', 'apt-get', 'dnf', 'yum', 'pacman', 'zypper', 'apk']) {
      expect(ask(name)).toContain('It is a real program')
    }
  })
})
