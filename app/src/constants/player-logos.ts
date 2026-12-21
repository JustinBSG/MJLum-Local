export interface PlayerLogo {
  id: string;
  label: string;
  svg: string;
}

const NAVY = "#17243B";

function wrapBadgeSvg(badgeFill: string, inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <circle cx="128" cy="128" r="120" fill="${badgeFill}"/>
  ${inner}
</svg>`;
}

export const PLAYER_LOGOS = [
  {
    id: "cat",
    label: "貓",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <circle cx="128" cy="128" r="120" fill="#FFF2DC"/>
  <path d="M 128 84 C 140 84, 150 86, 158 89 C 169 75, 181 62, 190 59 C 198 56, 204 63, 204 73 C 204 88, 202 106, 200 120 C 206 131, 209 143, 208 156 C 206 186, 178 206, 128 206 C 78 206, 50 186, 48 156 C 47 143, 50 131, 56 120 C 54 106, 52 88, 52 73 C 52 63, 58 56, 66 59 C 75 62, 87 75, 98 89 C 106 86, 116 84, 128 84 Z" fill="#F7B267" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M 168 95 C 176 84, 185 75, 190 74 C 193 73, 195 77, 194 84 C 193 93, 191 103, 189 111 Z" fill="#F9B5AC"/>
  <path d="M 88 95 C 80 84, 71 75, 66 74 C 63 73, 61 77, 62 84 C 63 93, 65 103, 67 111 Z" fill="#F9B5AC"/>
  <path d="M 128 91 V 107 M 112 93 L 115 106 M 144 93 L 141 106" stroke="#D97E38" stroke-width="7" stroke-linecap="round"/>
  <ellipse cx="128" cy="172" rx="34" ry="22" fill="#FFF7EA"/>
  <circle cx="96" cy="142" r="9.5" fill="${NAVY}"/>
  <circle cx="92.5" cy="138.5" r="3" fill="#FFFFFF"/>
  <circle cx="160" cy="142" r="9.5" fill="${NAVY}"/>
  <circle cx="156.5" cy="138.5" r="3" fill="#FFFFFF"/>
  <ellipse cx="75" cy="158" rx="11" ry="6.5" fill="#F4978E" opacity="0.65"/>
  <ellipse cx="181" cy="158" rx="11" ry="6.5" fill="#F4978E" opacity="0.65"/>
  <path d="M 120 155 Q 128 153 136 155 Q 134 164 128 166 Q 122 164 120 155 Z" fill="#E76F7A"/>
  <path d="M 128 165 V 172" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 111 173 Q 119.5 182 128 172 Q 136.5 182 145 173" fill="none" stroke="${NAVY}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 42 148 L 62 152 M 40 164 L 61 163 M 214 148 L 194 152 M 216 164 L 195 163" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>
</svg>`,
  },
  {
    id: "dog",
    label: "狗",
    svg: wrapBadgeSvg(
      "#EEF6FF",
      `<ellipse cx="52" cy="138" rx="22" ry="44" transform="rotate(14 52 138)" fill="#B97A45" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <ellipse cx="204" cy="138" rx="22" ry="44" transform="rotate(-14 204 138)" fill="#B97A45" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M 128 74 C 174 74, 200 100, 200 142 C 200 182, 172 204, 128 204 C 84 204, 56 182, 56 142 C 56 100, 82 74, 128 74 Z" fill="#E8B27D" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <ellipse cx="128" cy="169" rx="38" ry="26" fill="#FFF5E6"/>
  <circle cx="96" cy="132" r="9.5" fill="${NAVY}"/>
  <circle cx="92.5" cy="128.5" r="3" fill="#FFFFFF"/>
  <circle cx="160" cy="132" r="9.5" fill="${NAVY}"/>
  <circle cx="156.5" cy="128.5" r="3" fill="#FFFFFF"/>
  <ellipse cx="76" cy="148" rx="10" ry="6" fill="#F4978E" opacity="0.55"/>
  <ellipse cx="180" cy="148" rx="10" ry="6" fill="#F4978E" opacity="0.55"/>
  <path d="M 116 149 Q 128 145 140 149 Q 138 162 128 163 Q 118 162 116 149 Z" fill="${NAVY}"/>
  <path d="M 120 171 Q 128 189 136 171 Z" fill="#F07B8A" stroke="${NAVY}" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M 128 162 V 169" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 111 169 Q 119.5 178 128 169 Q 136.5 178 145 169" fill="none" stroke="${NAVY}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    ),
  },
  {
    id: "rabbit",
    label: "兔",
    svg: wrapBadgeSvg(
      "#FCEBF3",
      `<ellipse cx="94" cy="78" rx="22" ry="50" transform="rotate(-8 94 78)" fill="#FFFFFF" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <ellipse cx="162" cy="78" rx="22" ry="50" transform="rotate(8 162 78)" fill="#FFFFFF" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <ellipse cx="95" cy="80" rx="11" ry="33" transform="rotate(-8 95 80)" fill="#F9B5AC"/>
  <ellipse cx="161" cy="80" rx="11" ry="33" transform="rotate(8 161 80)" fill="#F9B5AC"/>
  <ellipse cx="128" cy="158" rx="72" ry="52" fill="#FFFFFF" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="96" cy="150" r="9" fill="${NAVY}"/>
  <circle cx="92.5" cy="146.5" r="2.8" fill="#FFFFFF"/>
  <circle cx="160" cy="150" r="9" fill="${NAVY}"/>
  <circle cx="156.5" cy="146.5" r="2.8" fill="#FFFFFF"/>
  <ellipse cx="75" cy="166" rx="12" ry="7" fill="#F9A8B8" opacity="0.7"/>
  <ellipse cx="181" cy="166" rx="12" ry="7" fill="#F9A8B8" opacity="0.7"/>
  <ellipse cx="128" cy="163" rx="8" ry="5.5" fill="#F28499"/>
  <path d="M 128 168 V 175 M 114 176 Q 121 184 128 175 Q 135 184 142 176" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    ),
  },
  {
    id: "mouse",
    label: "鼠",
    svg: wrapBadgeSvg(
      "#F2F4F8",
      `<circle cx="68" cy="92" r="40" fill="#C7CDD8" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="188" cy="92" r="40" fill="#C7CDD8" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="69" cy="93" r="24" fill="#F9B5AC"/>
  <circle cx="187" cy="93" r="24" fill="#F9B5AC"/>
  <path d="M 128 96 C 170 96, 198 122, 194 156 C 190 188, 162 204, 128 204 C 94 204, 66 188, 62 156 C 58 122, 86 96, 128 96 Z" fill="#D5DBE5" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="99" cy="142" r="9" fill="${NAVY}"/>
  <circle cx="95.5" cy="138.5" r="2.8" fill="#FFFFFF"/>
  <circle cx="157" cy="142" r="9" fill="${NAVY}"/>
  <circle cx="153.5" cy="138.5" r="2.8" fill="#FFFFFF"/>
  <ellipse cx="78" cy="158" rx="11" ry="6.5" fill="#F4978E" opacity="0.6"/>
  <ellipse cx="178" cy="158" rx="11" ry="6.5" fill="#F4978E" opacity="0.6"/>
  <ellipse cx="128" cy="160" rx="11" ry="7.5" fill="#F28482" stroke="${NAVY}" stroke-width="4.5"/>
  <path d="M 116 177 Q 128 186 140 177" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 46 154 L 68 158 M 44 170 L 67 168 M 210 154 L 188 158 M 212 170 L 189 168" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>`,
    ),
  },
  {
    id: "bear",
    label: "熊",
    svg: wrapBadgeSvg(
      "#F6ECE2",
      `<circle cx="72" cy="82" r="30" fill="#B87B4B" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="184" cy="82" r="30" fill="#B87B4B" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="73" cy="83" r="16" fill="#E2B48D"/>
  <circle cx="183" cy="83" r="16" fill="#E2B48D"/>
  <path d="M 128 76 C 174 76, 204 104, 204 144 C 204 184, 174 206, 128 206 C 82 206, 52 184, 52 144 C 52 104, 82 76, 128 76 Z" fill="#B87B4B" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <ellipse cx="128" cy="164" rx="39" ry="30" fill="#F1D3B3"/>
  <circle cx="94" cy="132" r="9.5" fill="${NAVY}"/>
  <circle cx="90.5" cy="128.5" r="3" fill="#FFFFFF"/>
  <circle cx="162" cy="132" r="9.5" fill="${NAVY}"/>
  <circle cx="158.5" cy="128.5" r="3" fill="#FFFFFF"/>
  <ellipse cx="74" cy="148" rx="10" ry="6" fill="#F4978E" opacity="0.5"/>
  <ellipse cx="182" cy="148" rx="10" ry="6" fill="#F4978E" opacity="0.5"/>
  <ellipse cx="128" cy="150" rx="12" ry="8.5" fill="${NAVY}"/>
  <path d="M 128 158 V 168 M 114 170 Q 128 182 142 170" fill="none" stroke="${NAVY}" stroke-width="5.5" stroke-linecap="round"/>`,
    ),
  },
  {
    id: "panda",
    label: "熊貓",
    svg: wrapBadgeSvg(
      "#EAF6EE",
      `<circle cx="70" cy="80" r="30" fill="${NAVY}" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="186" cy="80" r="30" fill="${NAVY}" stroke="${NAVY}" stroke-width="6"/>
  <path d="M 128 76 C 176 76, 204 104, 204 144 C 204 184, 174 206, 128 206 C 82 206, 52 184, 52 144 C 52 104, 80 76, 128 76 Z" fill="#FFFFFF" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <ellipse cx="92" cy="137" rx="21" ry="25" transform="rotate(18 92 137)" fill="${NAVY}"/>
  <ellipse cx="164" cy="137" rx="21" ry="25" transform="rotate(-18 164 137)" fill="${NAVY}"/>
  <circle cx="94" cy="135" r="7" fill="#FFFFFF"/>
  <circle cx="96" cy="135" r="3.5" fill="${NAVY}"/>
  <circle cx="162" cy="135" r="7" fill="#FFFFFF"/>
  <circle cx="160" cy="135" r="3.5" fill="${NAVY}"/>
  <ellipse cx="70" cy="162" rx="11" ry="6.5" fill="#F9A8B8" opacity="0.75"/>
  <ellipse cx="186" cy="162" rx="11" ry="6.5" fill="#F9A8B8" opacity="0.75"/>
  <path d="M 118 156 Q 128 153 138 156 Q 135 166 128 167 Q 121 166 118 156 Z" fill="${NAVY}"/>
  <path d="M 128 167 V 174 M 113 175 Q 120.5 183 128 174 Q 135.5 183 143 175" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    ),
  },
  {
    id: "koala",
    label: "樹熊",
    svg: wrapBadgeSvg(
      "#E8F4F2",
      `<circle cx="62" cy="110" r="38" fill="#A9B4C2" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="194" cy="110" r="38" fill="#A9B4C2" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="63" cy="112" r="22" fill="#F1F5F9"/>
  <circle cx="193" cy="112" r="22" fill="#F1F5F9"/>
  <path d="M 128 84 C 170 84, 196 110, 196 146 C 196 184, 168 204, 128 204 C 88 204, 60 184, 60 146 C 60 110, 86 84, 128 84 Z" fill="#A9B4C2" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="92" cy="136" r="8.5" fill="${NAVY}"/>
  <circle cx="89" cy="132.5" r="2.7" fill="#FFFFFF"/>
  <circle cx="164" cy="136" r="8.5" fill="${NAVY}"/>
  <circle cx="161" cy="132.5" r="2.7" fill="#FFFFFF"/>
  <ellipse cx="75" cy="154" rx="10" ry="6" fill="#F4978E" opacity="0.6"/>
  <ellipse cx="181" cy="154" rx="10" ry="6" fill="#F4978E" opacity="0.6"/>
  <ellipse cx="128" cy="146" rx="16" ry="23" fill="#3B4859" stroke="${NAVY}" stroke-width="4.5"/>
  <path d="M 114 179 Q 128 188 142 179" fill="none" stroke="${NAVY}" stroke-width="5.5" stroke-linecap="round"/>`,
    ),
  },
  {
    id: "fox",
    label: "狐狸",
    svg: wrapBadgeSvg(
      "#FFF0E5",
      `<path d="M 128 84 C 141 84, 152 87, 160 91 C 172 72, 185 57, 195 54 C 203 52, 208 59, 206 71 C 204 88, 201 106, 197 119 C 207 132, 212 146, 208 160 C 202 184, 174 204, 128 206 C 82 204, 54 184, 48 160 C 44 146, 49 132, 59 119 C 55 106, 52 88, 50 71 C 48 59, 53 52, 61 54 C 71 57, 84 72, 96 91 C 104 87, 115 84, 128 84 Z" fill="#EF7B45" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M 171 96 C 179 82, 189 72, 194 71 C 197 70, 198 75, 196 84 C 195 94, 192 104, 189 112 Z" fill="#FFF3E0"/>
  <path d="M 85 96 C 77 82, 67 72, 62 71 C 59 70, 58 75, 60 84 C 61 94, 64 104, 67 112 Z" fill="#FFF3E0"/>
  <path d="M 52 156 C 64 144, 86 144, 108 156 C 118 161, 124 166, 128 166 C 132 166, 138 161, 148 156 C 170 144, 192 144, 204 156 C 198 182, 171 201, 128 203 C 85 201, 58 182, 52 156 Z" fill="#FFFFFF"/>
  <circle cx="96" cy="138" r="9" fill="${NAVY}"/>
  <circle cx="92.5" cy="134.5" r="2.8" fill="#FFFFFF"/>
  <circle cx="160" cy="138" r="9" fill="${NAVY}"/>
  <circle cx="156.5" cy="134.5" r="2.8" fill="#FFFFFF"/>
  <ellipse cx="76" cy="156" rx="10" ry="6" fill="#F4978E" opacity="0.55"/>
  <ellipse cx="180" cy="156" rx="10" ry="6" fill="#F4978E" opacity="0.55"/>
  <ellipse cx="128" cy="166" rx="10" ry="7" fill="${NAVY}"/>
  <path d="M 113 181 Q 128 190 143 181" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>`,
    ),
  },
  {
    id: "wolf",
    label: "狼",
    svg: wrapBadgeSvg(
      "#EBF0F7",
      `<path d="M 128 84 C 141 84, 151 87, 159 91 C 171 71, 183 54, 193 52 C 201 50, 205 58, 203 71 C 201 88, 199 107, 195 121 C 204 134, 207 148, 204 162 C 198 187, 170 205, 128 206 C 86 205, 58 187, 52 162 C 49 148, 52 134, 61 121 C 57 107, 55 88, 53 71 C 51 58, 55 50, 63 52 C 73 54, 85 71, 97 91 C 105 87, 115 84, 128 84 Z" fill="#7B8A9E" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M 171 96 C 179 81, 188 70, 193 69 C 196 68, 197 73, 195 83 C 194 94, 191 104, 188 112 Z" fill="#CBD5E1"/>
  <path d="M 85 96 C 77 81, 68 70, 63 69 C 60 68, 59 73, 61 83 C 62 94, 65 104, 68 112 Z" fill="#CBD5E1"/>
  <path d="M 55 156 C 68 144, 92 146, 114 156 L 128 134 L 142 156 C 164 146, 188 144, 201 156 C 195 184, 169 202, 128 203 C 87 202, 61 184, 55 156 Z" fill="#F1F5F9"/>
  <circle cx="95" cy="136" r="9" fill="${NAVY}"/>
  <circle cx="91.5" cy="132.5" r="2.8" fill="#FFFFFF"/>
  <circle cx="161" cy="136" r="9" fill="${NAVY}"/>
  <circle cx="157.5" cy="132.5" r="2.8" fill="#FFFFFF"/>
  <path d="M 118 160 Q 128 157 138 160 Q 135 170 128 171 Q 121 170 118 160 Z" fill="${NAVY}"/>
  <path d="M 128 171 V 178 M 112 179 Q 120 187 128 178 Q 136 187 144 179" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    ),
  },
  {
    id: "lion",
    label: "獅子",
    svg: wrapBadgeSvg(
      "#FFF5D6",
      `<circle cx="128" cy="132" r="82" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="128" cy="54" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="176" cy="70" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="204" cy="112" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="200" cy="160" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="164" cy="196" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="128" cy="206" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="92" cy="196" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="56" cy="160" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="52" cy="112" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="80" cy="70" r="20" fill="#C86D2D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="128" cy="132" r="76" fill="#C86D2D"/>
  <circle cx="84" cy="86" r="18" fill="#F7C55F" stroke="${NAVY}" stroke-width="5.5"/>
  <circle cx="172" cy="86" r="18" fill="#F7C55F" stroke="${NAVY}" stroke-width="5.5"/>
  <circle cx="84" cy="87" r="9" fill="#D9823B"/>
  <circle cx="172" cy="87" r="9" fill="#D9823B"/>
  <circle cx="128" cy="138" r="56" fill="#F7C55F" stroke="${NAVY}" stroke-width="6"/>
  <ellipse cx="128" cy="160" rx="30" ry="20" fill="#FFF4D8"/>
  <circle cx="102" cy="130" r="8.5" fill="${NAVY}"/>
  <circle cx="99" cy="126.5" r="2.7" fill="#FFFFFF"/>
  <circle cx="154" cy="130" r="8.5" fill="${NAVY}"/>
  <circle cx="151" cy="126.5" r="2.7" fill="#FFFFFF"/>
  <path d="M 119 147 Q 128 144 137 147 Q 134 156 128 157 Q 122 156 119 147 Z" fill="${NAVY}"/>
  <path d="M 128 157 V 163 M 114 164 Q 121 172 128 163 Q 135 172 142 164" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    ),
  },
  {
    id: "tiger",
    label: "老虎",
    svg: wrapBadgeSvg(
      "#FFF1D6",
      `<circle cx="72" cy="82" r="27" fill="#F59E3D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="184" cy="82" r="27" fill="#F59E3D" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="74" cy="84" r="14" fill="#FFF3DC"/>
  <circle cx="182" cy="84" r="14" fill="#FFF3DC"/>
  <path d="M 128 76 C 176 76, 206 104, 204 146 C 202 184, 174 206, 128 206 C 82 206, 54 184, 52 146 C 50 104, 80 76, 128 76 Z" fill="#F59E3D" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M 106 86 H 150 M 114 99 H 142 M 128 78 V 110" stroke="${NAVY}" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M 55 138 L 74 142 M 57 154 L 76 155 M 201 138 L 182 142 M 199 154 L 180 155" stroke="${NAVY}" stroke-width="6.5" stroke-linecap="round"/>
  <ellipse cx="128" cy="170" rx="36" ry="23" fill="#FFFFFF"/>
  <circle cx="96" cy="134" r="9" fill="${NAVY}"/>
  <circle cx="92.5" cy="130.5" r="2.8" fill="#FFFFFF"/>
  <circle cx="160" cy="134" r="9" fill="${NAVY}"/>
  <circle cx="156.5" cy="130.5" r="2.8" fill="#FFFFFF"/>
  <path d="M 119 152 Q 128 149 137 152 Q 134 161 128 162 Q 122 161 119 152 Z" fill="#E76F7A"/>
  <path d="M 128 162 V 169 M 112 170 Q 120 179 128 169 Q 136 179 144 170" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    ),
  },
  {
    id: "cow",
    label: "乳牛",
    svg: wrapBadgeSvg(
      "#ECF7EE",
      `<path d="M 88 86 C 72 78, 66 64, 72 52 C 80 58, 92 68, 102 80 Z" fill="#F4D9A0" stroke="${NAVY}" stroke-width="5.5" stroke-linejoin="round"/>
  <path d="M 168 86 C 184 78, 190 64, 184 52 C 176 58, 164 68, 154 80 Z" fill="#F4D9A0" stroke="${NAVY}" stroke-width="5.5" stroke-linejoin="round"/>
  <ellipse cx="52" cy="116" rx="22" ry="13" transform="rotate(-18 52 116)" fill="#FFFFFF" stroke="${NAVY}" stroke-width="5.5"/>
  <ellipse cx="204" cy="116" rx="22" ry="13" transform="rotate(18 204 116)" fill="#FFFFFF" stroke="${NAVY}" stroke-width="5.5"/>
  <ellipse cx="52" cy="117" rx="12" ry="6.5" transform="rotate(-18 52 117)" fill="#F9B5AC"/>
  <ellipse cx="204" cy="117" rx="12" ry="6.5" transform="rotate(18 204 117)" fill="#F9B5AC"/>
  <path d="M 128 80 C 172 80, 194 106, 194 146 C 194 184, 168 206, 128 206 C 88 206, 62 184, 62 146 C 62 106, 84 80, 128 80 Z" fill="#FFFFFF" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M 134 81 C 166 83, 187 100, 192 126 C 179 124, 170 112, 158 106 C 146 100, 136 96, 134 81 Z" fill="${NAVY}"/>
  <circle cx="96" cy="128" r="9" fill="${NAVY}"/>
  <circle cx="92.5" cy="124.5" r="2.8" fill="#FFFFFF"/>
  <circle cx="160" cy="128" r="9" fill="${NAVY}"/>
  <circle cx="156.5" cy="124.5" r="2.8" fill="#FFFFFF"/>
  <ellipse cx="128" cy="174" rx="52" ry="30" fill="#FAD2D2" stroke="${NAVY}" stroke-width="5.5"/>
  <ellipse cx="107" cy="168" rx="6" ry="8" fill="${NAVY}"/>
  <ellipse cx="149" cy="168" rx="6" ry="8" fill="${NAVY}"/>
  <path d="M 114 184 Q 128 193 142 184" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>`,
    ),
  },
  {
    id: "gold-ox",
    label: "金牛",
    svg: wrapBadgeSvg(
      "#FFF6D1",
      `<path d="M 86 90 C 60 82, 46 62, 54 44 C 66 56, 82 68, 102 78 Z" fill="#FFF3C4" stroke="${NAVY}" stroke-width="5.5" stroke-linejoin="round"/>
  <path d="M 170 90 C 196 82, 210 62, 202 44 C 190 56, 174 68, 154 78 Z" fill="#FFF3C4" stroke="${NAVY}" stroke-width="5.5" stroke-linejoin="round"/>
  <ellipse cx="52" cy="116" rx="22" ry="13" transform="rotate(-18 52 116)" fill="#F5C032" stroke="${NAVY}" stroke-width="5.5"/>
  <ellipse cx="204" cy="116" rx="22" ry="13" transform="rotate(18 204 116)" fill="#F5C032" stroke="${NAVY}" stroke-width="5.5"/>
  <path d="M 128 78 C 174 78, 196 104, 196 144 C 196 182, 168 204, 128 204 C 88 204, 60 182, 60 144 C 60 104, 82 78, 128 78 Z" fill="#F5C032" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="128" cy="96" r="8" fill="#FFF3C4"/>
  <circle cx="96" cy="126" r="9" fill="${NAVY}"/>
  <circle cx="92.5" cy="122.5" r="2.8" fill="#FFFFFF"/>
  <circle cx="160" cy="126" r="9" fill="${NAVY}"/>
  <circle cx="156.5" cy="122.5" r="2.8" fill="#FFFFFF"/>
  <ellipse cx="128" cy="170" rx="50" ry="29" fill="#FCE28B" stroke="${NAVY}" stroke-width="5.5"/>
  <ellipse cx="107" cy="164" rx="5.5" ry="7.5" fill="${NAVY}"/>
  <ellipse cx="149" cy="164" rx="5.5" ry="7.5" fill="${NAVY}"/>
  <circle cx="128" cy="196" r="14" fill="none" stroke="#D97706" stroke-width="7"/>
  <circle cx="128" cy="196" r="14" fill="none" stroke="${NAVY}" stroke-width="2.5"/>`,
    ),
  },
  {
    id: "pig",
    label: "豬",
    svg: wrapBadgeSvg(
      "#FFF0F3",
      `<path d="M 60 112 C 48 88, 52 64, 68 62 C 82 60, 96 74, 102 90 Z" fill="#F48FA3" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M 196 112 C 208 88, 204 64, 188 62 C 174 60, 160 74, 154 90 Z" fill="#F48FA3" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="128" cy="142" r="72" fill="#FBB6C2" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="92" cy="128" r="9" fill="${NAVY}"/>
  <circle cx="88.5" cy="124.5" r="2.8" fill="#FFFFFF"/>
  <circle cx="164" cy="128" r="9" fill="${NAVY}"/>
  <circle cx="160.5" cy="124.5" r="2.8" fill="#FFFFFF"/>
  <ellipse cx="72" cy="148" rx="10" ry="6" fill="#F472B6" opacity="0.45"/>
  <ellipse cx="184" cy="148" rx="10" ry="6" fill="#F472B6" opacity="0.45"/>
  <ellipse cx="128" cy="154" rx="34" ry="23" fill="#F794A8" stroke="${NAVY}" stroke-width="5.5"/>
  <ellipse cx="115" cy="154" rx="5.5" ry="8" fill="${NAVY}"/>
  <ellipse cx="141" cy="154" rx="5.5" ry="8" fill="${NAVY}"/>
  <path d="M 115 186 Q 128 195 141 186" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>`,
    ),
  },
  {
    id: "monkey",
    label: "猴",
    svg: wrapBadgeSvg(
      "#F9F0E1",
      `<circle cx="52" cy="134" r="28" fill="#9E6338" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="204" cy="134" r="28" fill="#9E6338" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="53" cy="134" r="15" fill="#F4D0A8"/>
  <circle cx="203" cy="134" r="15" fill="#F4D0A8"/>
  <path d="M 122 72 Q 128 54 138 66 Q 134 74 128 76 Z" fill="#9E6338" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/>
  <circle cx="128" cy="140" r="68" fill="#9E6338" stroke="${NAVY}" stroke-width="6"/>
  <path d="M 128 106 C 144 92, 174 96, 176 126 C 178 144, 184 152, 182 168 C 178 190, 156 202, 128 202 C 100 202, 78 190, 74 168 C 72 152, 78 144, 80 126 C 82 96, 112 92, 128 106 Z" fill="#F7D7B5"/>
  <circle cx="102" cy="130" r="9" fill="${NAVY}"/>
  <circle cx="98.5" cy="126.5" r="2.8" fill="#FFFFFF"/>
  <circle cx="154" cy="130" r="9" fill="${NAVY}"/>
  <circle cx="150.5" cy="126.5" r="2.8" fill="#FFFFFF"/>
  <ellipse cx="82" cy="148" rx="9" ry="5.5" fill="#F4978E" opacity="0.6"/>
  <ellipse cx="174" cy="148" rx="9" ry="5.5" fill="#F4978E" opacity="0.6"/>
  <circle cx="121" cy="151" r="3.5" fill="${NAVY}"/>
  <circle cx="135" cy="151" r="3.5" fill="${NAVY}"/>
  <path d="M 104 168 Q 128 184 152 168" fill="none" stroke="${NAVY}" stroke-width="5.5" stroke-linecap="round"/>`,
    ),
  },
  {
    id: "gorilla",
    label: "猩猩",
    svg: wrapBadgeSvg(
      "#ECEFF4",
      `<circle cx="52" cy="136" r="24" fill="#475161" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="204" cy="136" r="24" fill="#475161" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="53" cy="136" r="11" fill="#8E98A8"/>
  <circle cx="203" cy="136" r="11" fill="#8E98A8"/>
  <path d="M 128 66 C 168 66, 194 94, 196 138 C 198 182, 170 206, 128 206 C 86 206, 58 182, 60 138 C 62 94, 88 66, 128 66 Z" fill="#475161" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M 128 106 C 146 98, 170 104, 174 128 C 176 144, 182 152, 180 170 C 176 190, 156 200, 128 200 C 100 200, 80 190, 76 170 C 74 152, 80 144, 82 128 C 86 104, 110 98, 128 106 Z" fill="#9AA4B4"/>
  <path d="M 88 114 Q 128 106 168 114" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>
  <circle cx="102" cy="130" r="8.5" fill="${NAVY}"/>
  <circle cx="99" cy="126.5" r="2.7" fill="#FFFFFF"/>
  <circle cx="154" cy="130" r="8.5" fill="${NAVY}"/>
  <circle cx="151" cy="126.5" r="2.7" fill="#FFFFFF"/>
  <ellipse cx="117" cy="153" rx="6" ry="7.5" fill="${NAVY}"/>
  <ellipse cx="139" cy="153" rx="6" ry="7.5" fill="${NAVY}"/>
  <path d="M 106 174 Q 128 186 150 174" fill="none" stroke="${NAVY}" stroke-width="5.5" stroke-linecap="round"/>`,
    ),
  },
  {
    id: "frog",
    label: "青蛙",
    svg: wrapBadgeSvg(
      "#E8F8E5",
      `<circle cx="82" cy="96" r="34" fill="#7ED957" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="174" cy="96" r="34" fill="#7ED957" stroke="${NAVY}" stroke-width="6"/>
  <ellipse cx="128" cy="152" rx="80" ry="52" fill="#7ED957" stroke="${NAVY}" stroke-width="6"/>
  <path d="M 52 138 C 60 118, 92 108, 128 108 C 164 108, 196 118, 204 138" fill="#7ED957"/>
  <circle cx="82" cy="96" r="21" fill="#FFFFFF" stroke="${NAVY}" stroke-width="4.5"/>
  <circle cx="174" cy="96" r="21" fill="#FFFFFF" stroke="${NAVY}" stroke-width="4.5"/>
  <circle cx="82" cy="96" r="10.5" fill="${NAVY}"/>
  <circle cx="78.5" cy="92.5" r="3.2" fill="#FFFFFF"/>
  <circle cx="174" cy="96" r="10.5" fill="${NAVY}"/>
  <circle cx="170.5" cy="92.5" r="3.2" fill="#FFFFFF"/>
  <ellipse cx="74" cy="150" rx="12" ry="7" fill="#F4978E" opacity="0.65"/>
  <ellipse cx="182" cy="150" rx="12" ry="7" fill="#F4978E" opacity="0.65"/>
  <circle cx="117" cy="138" r="3.5" fill="${NAVY}"/>
  <circle cx="139" cy="138" r="3.5" fill="${NAVY}"/>
  <path d="M 88 158 Q 128 186 168 158" fill="none" stroke="${NAVY}" stroke-width="6" stroke-linecap="round"/>`,
    ),
  },
  {
    id: "snail",
    label: "蝸牛",
    svg: wrapBadgeSvg(
      "#EAF7F5",
      `<circle cx="128" cy="110" r="62" fill="#D97B48" stroke="${NAVY}" stroke-width="6"/>
  <path d="M 128 110 C 128 98, 142 98, 142 110 C 142 126, 114 128, 112 108 C 110 84, 152 80, 158 108 C 164 140, 114 148, 96 124" fill="none" stroke="${NAVY}" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M 96 126 L 90 76" stroke="${NAVY}" stroke-width="8" stroke-linecap="round"/>
  <path d="M 160 126 L 166 76" stroke="${NAVY}" stroke-width="8" stroke-linecap="round"/>
  <path d="M 96 126 L 90 76" stroke="#F6D08A" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M 160 126 L 166 76" stroke="#F6D08A" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="88" cy="70" r="19" fill="#FFFFFF" stroke="${NAVY}" stroke-width="5.5"/>
  <circle cx="168" cy="70" r="19" fill="#FFFFFF" stroke="${NAVY}" stroke-width="5.5"/>
  <circle cx="90" cy="71" r="9" fill="${NAVY}"/>
  <circle cx="87" cy="68" r="2.8" fill="#FFFFFF"/>
  <circle cx="166" cy="71" r="9" fill="${NAVY}"/>
  <circle cx="163" cy="68" r="2.8" fill="#FFFFFF"/>
  <ellipse cx="128" cy="164" rx="60" ry="40" fill="#F6D08A" stroke="${NAVY}" stroke-width="6"/>
  <ellipse cx="90" cy="166" rx="11" ry="6.5" fill="#F4978E" opacity="0.65"/>
  <ellipse cx="166" cy="166" rx="11" ry="6.5" fill="#F4978E" opacity="0.65"/>
  <circle cx="118" cy="154" r="3" fill="${NAVY}"/>
  <circle cx="138" cy="154" r="3" fill="${NAVY}"/>
  <path d="M 110 168 Q 128 182 146 168" fill="none" stroke="${NAVY}" stroke-width="5.5" stroke-linecap="round"/>`,
    ),
  },
] as const satisfies readonly PlayerLogo[];

export type PlayerLogoId = (typeof PLAYER_LOGOS)[number]["id"];

export const PLAYER_LOGO_MAP: Readonly<Record<string, PlayerLogo>> = Object.fromEntries(
  PLAYER_LOGOS.map((logo) => [logo.id, logo]),
);

export function isPlayerLogoId(value: string): value is PlayerLogoId {
  return Object.prototype.hasOwnProperty.call(PLAYER_LOGO_MAP, value);
}

export function playerLogoSvg(avatar: string): string | null {
  return PLAYER_LOGO_MAP[avatar]?.svg ?? null;
}

export function defaultPlayerLogo(index: number): PlayerLogoId {
  const item = PLAYER_LOGOS[((index % PLAYER_LOGOS.length) + PLAYER_LOGOS.length) % PLAYER_LOGOS.length];
  return item.id;
}

export function nextUnusedPlayerLogo(used: readonly string[]): PlayerLogoId {
  const usedSet = new Set(used);
  return PLAYER_LOGOS.find((logo) => !usedSet.has(logo.id))?.id ?? defaultPlayerLogo(used.length);
}
