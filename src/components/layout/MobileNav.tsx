"use client"

import { useState } from "react"
import IconButton from "@mui/material/IconButton"
import Drawer from "@mui/material/Drawer"
import Box from "@mui/material/Box"
import List from "@mui/material/List"
import ListItemButton from "@mui/material/ListItemButton"
import ListItemText from "@mui/material/ListItemText"
import ListSubheader from "@mui/material/ListSubheader"
import MenuIcon from "@mui/icons-material/Menu"
import NextLink from "@/components/ui/NextLink"
// server-only 파일이지만 type만 가져오므로 클라이언트 번들에 들어가지 않습니다.
import type { NavGroup } from "@/lib/menus"

// 모바일 햄버거 메뉴 (오른쪽에서 열리는 Drawer)
// 링크 주소는 Header(서버)에서 getNavMenus()로 미리 만들어 넘겨줍니다.
export default function MobileNav({ menus }: { menus: NavGroup[] }) {
  const [open, setOpen] = useState(false)

  return (
    <Box sx={{ display: { md: "none" } }}>
      <IconButton color="inherit" aria-label="메뉴 열기" onClick={() => setOpen(true)}>
        <MenuIcon />
      </IconButton>

      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 260 }} role="navigation">
          {menus.map((group) => (
            <List
              key={group.id}
              dense
              subheader={
                <ListSubheader sx={{ fontWeight: 700, color: "primary.main" }}>{group.name}</ListSubheader>
              }
            >
              {group.links.map((menu) => (
                <ListItemButton
                  key={menu.id}
                  component={NextLink}
                  href={menu.href}
                  onClick={() => setOpen(false)}
                  sx={{ pl: 3 }}
                >
                  <ListItemText primary={menu.name} />
                </ListItemButton>
              ))}
            </List>
          ))}
        </Box>
      </Drawer>
    </Box>
  )
}
