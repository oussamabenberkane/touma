const codes =
  "DZ AF ZA AL DE AD AO SA AR AM AU AT AZ BE BJ BY BO BA BW BR BG BF BI KH CM CA CV CF CL CN CY CO KM CG CD KR KP CR CI HR CU DK DJ EG AE EC ER ES EE US ET FI FR GA GM GE GH GR GT GN GQ GW HT HN HU IN ID IQ IR IE IS IL IT JM JP JO KZ KE KG KW LA LS LV LB LR LY LT LU MK MG MY MW ML MT MA MU MR MX MD MC MN ME MZ NA NP NI NE NG NO NZ OM UG UZ PK PS PA PY NL PE PH PL PT QA DO RO GB RU RW SN RS SC SL SG SK SI SO SD SS LK SE CH SY TJ TZ TD CZ TH TG TN TM TR UA UY VE VN YE ZM ZW".split(" ");

const names = new Intl.DisplayNames("fr", { type: "region" });

export const countries = codes
  .map((code) => [code, names.of(code) ?? code] as const)
  .sort((a, b) => a[1].localeCompare(b[1], "fr"));
