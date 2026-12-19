# SPDX-License-Identifier: AGPL-3.0-only
# Задание 08. При ADC0 ниже 512 двигатель выключен.
.text
.globl _start
_start:
    lui x5, 0x40000
    addi x7, x0, 512
loop:
    lw x6, 8(x5)
    bltu x6, x7, stop
    sw x6, 16(x5)
    jal x0, loop
stop:
    sw x0, 16(x5)
    jal x0, loop
