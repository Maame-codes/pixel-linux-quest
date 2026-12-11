// The machines of Distro Families (World 1, Level 2): one small system per
// task, each a different distribution. What matters on each is what a real
// install of that distribution has: its /etc/os-release, the files and
// folders in /etc that give the family away, and the kernel it runs.
//
// FACTS TO CHECK. No Docker here, so these were written from the
// distributions' own packages and from memory of real installs, not read
// off a running system:
// - Arch: os-release as in the `filesystem` package (read on 11 December
//   2026 from the package's source; a newer package has a different
//   BUG_REPORT_URL).
// - Rocky 9.4: the lines its `rocky-release` package writes (read from the
//   package's spec file on the same day); the values are those of 9.4.
// - Ubuntu 24.04, Debian 12, Alpine 3.20 and Linux Mint 22: os-release as on
//   a fresh install of each.
// - Kernel releases: the kernels those releases shipped with.
// /etc holds only a handful of the entries a real /etc has.

import { dir, file, type DirNode, type FsNode } from '../../shell'

type Machine = {
  osRelease: string
  /** `uname -r` */
  kernel: string
  /** `uname -v` */
  build: string
  /** What else is in /etc, besides os-release, hostname, hosts and passwd. */
  etc: Record<string, FsNode>
  host: string
}

function machine(m: Machine): DirNode {
  return dir({
    etc: dir({
      ...m.etc,
      hostname: file(m.host),
      hosts: file(`127.0.0.1 localhost\n127.0.1.1 ${m.host}`),
      'os-release': file(m.osRelease),
      passwd: file('root:x:0:0:root:/root:/bin/bash\npip:x:1000:1000:Pip:/home/pip:/bin/bash'),
    }),
    home: dir({ pip: dir({}) }),
    proc: dir({ sys: dir({ kernel: dir({ osrelease: file(m.kernel), version: file(m.build) }) }) }),
  })
}

const lines = (...text: string[]) => text.join('\n')

/** Task 1. A web server: Ubuntu 24.04 LTS. */
export const UBUNTU_HOST = 'web-01'
export const ubuntuServer = (): DirNode =>
  machine({
    host: UBUNTU_HOST,
    kernel: '6.8.0-31-generic',
    build: '#31-Ubuntu SMP PREEMPT_DYNAMIC Sat Apr 20 00:40:06 UTC 2024',
    osRelease: lines(
      'PRETTY_NAME="Ubuntu 24.04 LTS"',
      'NAME="Ubuntu"',
      'VERSION_ID="24.04"',
      'VERSION="24.04 LTS (Noble Numbat)"',
      'VERSION_CODENAME=noble',
      'ID=ubuntu',
      'ID_LIKE=debian',
      'HOME_URL="https://www.ubuntu.com/"',
      'SUPPORT_URL="https://help.ubuntu.com/"',
      'BUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"',
      'PRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"',
      'UBUNTU_CODENAME=noble',
      'LOGO=ubuntu-logo',
    ),
    etc: {
      apt: dir({}),
      debian_version: file('trixie/sid'),
      'lsb-release': file(
        lines('DISTRIB_ID=Ubuntu', 'DISTRIB_RELEASE=24.04', 'DISTRIB_CODENAME=noble', 'DISTRIB_DESCRIPTION="Ubuntu 24.04 LTS"'),
      ),
    },
  })

/** Task 2. A database server: Rocky Linux 9.4. */
export const ROCKY_HOST = 'db-02'
export const rockyServer = (): DirNode =>
  machine({
    host: ROCKY_HOST,
    kernel: '5.14.0-427.13.1.el9_4.x86_64',
    build: '#1 SMP PREEMPT_DYNAMIC Wed May 1 19:11:28 UTC 2024',
    osRelease: lines(
      'NAME="Rocky Linux"',
      'VERSION="9.4 (Blue Onyx)"',
      'ID="rocky"',
      'ID_LIKE="rhel centos fedora"',
      'VERSION_ID="9.4"',
      'PLATFORM_ID="platform:el9"',
      'PRETTY_NAME="Rocky Linux 9.4 (Blue Onyx)"',
      'ANSI_COLOR="0;32"',
      'LOGO="fedora-logo-icon"',
      'CPE_NAME="cpe:/o:rocky:rocky:9::baseos"',
      'HOME_URL="https://rockylinux.org/"',
      'BUG_REPORT_URL="https://bugs.rockylinux.org/"',
      'SUPPORT_END="2032-05-31"',
      'ROCKY_SUPPORT_PRODUCT="Rocky-Linux-9"',
      'ROCKY_SUPPORT_PRODUCT_VERSION="9.4"',
      'REDHAT_SUPPORT_PRODUCT="Rocky Linux"',
      'REDHAT_SUPPORT_PRODUCT_VERSION="9.4"',
    ),
    etc: {
      dnf: dir({}),
      'redhat-release': file('Rocky Linux release 9.4 (Blue Onyx)'),
      'rocky-release': file('Rocky Linux release 9.4 (Blue Onyx)'),
      'yum.repos.d': dir({}),
    },
  })

/** Task 3. A mail server: Debian 12.5. */
export const DEBIAN_HOST = 'mail-01'
export const debianServer = (): DirNode =>
  machine({
    host: DEBIAN_HOST,
    kernel: '6.1.0-18-amd64',
    build: '#1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01)',
    osRelease: lines(
      'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"',
      'NAME="Debian GNU/Linux"',
      'VERSION_ID="12"',
      'VERSION="12 (bookworm)"',
      'VERSION_CODENAME=bookworm',
      'ID=debian',
      'HOME_URL="https://www.debian.org/"',
      'SUPPORT_URL="https://www.debian.org/support"',
      'BUG_REPORT_URL="https://bugs.debian.org/"',
    ),
    etc: {
      apt: dir({}),
      debian_version: file('12.5'),
    },
  })

/** Task 4. A developer's own machine: Arch Linux. */
export const ARCH_HOST = 'dev-box'
export const archBox = (): DirNode =>
  machine({
    host: ARCH_HOST,
    kernel: '6.9.7-arch1-1',
    build: '#1 SMP PREEMPT_DYNAMIC Fri, 28 Jun 2024 04:32:50 +0000',
    osRelease: lines(
      'NAME="Arch Linux"',
      'PRETTY_NAME="Arch Linux"',
      'ID=arch',
      'BUILD_ID=rolling',
      'ANSI_COLOR="38;2;23;147;209"',
      'HOME_URL="https://archlinux.org/"',
      'DOCUMENTATION_URL="https://wiki.archlinux.org/"',
      'SUPPORT_URL="https://bbs.archlinux.org/"',
      'BUG_REPORT_URL="https://bugs.archlinux.org/"',
      'PRIVACY_POLICY_URL="https://terms.archlinux.org/docs/privacy-policy/"',
      'LOGO=archlinux-logo',
    ),
    etc: {
      'arch-release': file(''),
      'pacman.conf': file('[options]\nHoldPkg     = pacman glibc\nArchitecture = auto'),
      'pacman.d': dir({}),
    },
  })

/** Task 5. A container built on Alpine Linux 3.20, running on an Ubuntu server. */
export const ALPINE_HOST = 'api-7f9c'
export const alpineContainer = (): DirNode =>
  machine({
    host: ALPINE_HOST,
    // A container has no kernel of its own: these are the Ubuntu host's.
    kernel: '6.8.0-45-generic',
    build: '#45-Ubuntu SMP PREEMPT_DYNAMIC Fri Aug 30 12:02:04 UTC 2024',
    osRelease: lines(
      'NAME="Alpine Linux"',
      'ID=alpine',
      'VERSION_ID=3.20.3',
      'PRETTY_NAME="Alpine Linux v3.20"',
      'HOME_URL="https://alpinelinux.org/"',
      'BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"',
    ),
    etc: {
      'alpine-release': file('3.20.3'),
      apk: dir({}),
    },
  })

/** The final challenge. A laptop: Linux Mint 22. */
export const MINT_HOST = 'laptop-07'
export const mintLaptop = (): DirNode =>
  machine({
    host: MINT_HOST,
    kernel: '6.8.0-38-generic',
    build: '#38-Ubuntu SMP PREEMPT_DYNAMIC Fri Jun  7 15:25:01 UTC 2024',
    osRelease: lines(
      'NAME="Linux Mint"',
      'VERSION="22 (Wilma)"',
      'ID=linuxmint',
      'ID_LIKE="ubuntu debian"',
      'PRETTY_NAME="Linux Mint 22"',
      'VERSION_ID="22"',
      'HOME_URL="https://www.linuxmint.com/"',
      'SUPPORT_URL="https://forums.linuxmint.com/"',
      'BUG_REPORT_URL="http://linuxmint-troubleshooting-guide.readthedocs.io/en/latest/"',
      'PRIVACY_POLICY_URL="https://www.linuxmint.com/"',
      'VERSION_CODENAME=wilma',
      'UBUNTU_CODENAME=noble',
    ),
    etc: {
      apt: dir({}),
      debian_version: file('trixie/sid'),
      linuxmint: dir({}),
      'lsb-release': file(
        lines('DISTRIB_ID=LinuxMint', 'DISTRIB_RELEASE=22', 'DISTRIB_CODENAME=wilma', 'DISTRIB_DESCRIPTION="Linux Mint 22 Wilma"'),
      ),
    },
  })
