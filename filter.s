# SPDX-License-Identifier: AGPL-3.0-only
# ADC0 на J11. Зажечь индикатор при коде 512 и выше.
lui x5, 0x40000
loop: lw x6, 8(x5)
sltiu x7, x6, 512
xori x7, x7, 1
sw x7, 4(x5)
jal x0, loop
