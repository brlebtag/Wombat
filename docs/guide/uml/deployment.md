<!-- diagram: uml deployment -->
# Deployment diagrams

A deployment diagram shows **where the software runs**: the machines and devices (nodes), the software environments on them, the files (artifacts) deployed there, and the networks between them. Use it to explain how a system is installed: which server runs what, and how they talk.

## At a glance

<!-- picture: uml/deployment-glance -->
```wombat
diagram uml deployment "Shop"

device phone "Phone" <<mobile>>
node server "App server" {
  environment jvm "JVM" {
    artifact shop "shop.war" <<executable>>
  }
}
node db "Database server"
component Orders

phone "*" -- "1" server : HTTPS
server -- db : TCP/IP
shop ..> Orders <<manifest>>
```

![A phone node linked by HTTPS to the App server node, which holds the JVM, which holds the artifact shop.war; the App server is linked to the Database server, and shop.war manifests the component Orders](../img/uml/deployment-glance.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=NY9NS8QwEIbv8yte5ii04nVZAqIHFcTCFu9pM2uzNB8k2arI_ndJt3uZDwae5x1j9VfSDmc3w0icw68TX8CHKUQmMrLYURCn4AXc1cbY710Y7CxKkQ9GkCUtksCPMW4z448A8YtNwa_A0-LAb5_v1wugU7FHPRbkKURwre23ThUuPzKeix5WAXChy1VjBvCzLnrQ-eZkGoOLwVfDRzKSMtGW9Y7RNOAHvsXb4aXvuwNta9NU4A79U3f_2tEao23Vhqk_am-PkotS9A8&name=uml-deployment-glance)

## Your first one

<!-- picture: uml/deployment-first -->
```wombat
diagram uml deployment "A website"
node web "Web server" {
  artifact site "site.zip"
}
node db "Database"
web -- db : TCP/IP
```

![Two 3D boxes: the Web server, holding the artifact site.zip, linked to the Database by a line named TCP/IP](../img/uml/deployment-first.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=JYyxCsJAEET7_Yph-5jeTmJjlyJgvedt5CCXhLs1EsV_D4vNwDzmTUzyLJLxyhOirtOyZ50NfMFbQ02mTPMS1Rv4rgFVy6aF8SVAiqVRHgYfgj1Pn7Qy_f5SDOCrmASpyuQXTePwjKHr21tPBw&name=uml-deployment-first)

- `node web "Web server"` is a **node**: a 3D box, something that runs software.
- `artifact site "site.zip"` is an **artifact**: a file, with the page icon. Inside a node's block, it is deployed there.
- `web -- db` is a **communication path**: a network between the two nodes.

## Nodes, devices and environments

<!-- picture: uml/deployment-kinds -->
```wombat
diagram uml deployment "Kinds of node" direction=right
device phone "Phone"
node server "Server" {
  environment docker "Docker" {
    environment jvm "JVM"
  }
}
phone -- server
```

![A 3D box «device» Phone linked to the node Server, which holds the «executionEnvironment» Docker, which holds the «executionEnvironment» JVM](../img/uml/deployment-kinds.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=VY2xCsJQDEX3fMUlez_BzUkRBMG9NLGN9iXltT4o0n-Xti5OZziXc8XqNtcJ79RDdOhjTuoT-GwuI-IBD1GGWNZmsvBDtrabSLRYoxi6cAVfVzCtU4yai2bwbSPjQ4B6sRy-lSWa1-qPG3f_v3iWBD7dL0zAQgvtJ1X1S9MX&name=uml-deployment-kinds)

| Written | What it is |
|---|---|
| `node` | anything that runs software |
| `device` | a physical machine: a phone, a router, a sensor |
| `environment` | software that runs other software: an operating system, a container, a virtual machine, a browser |

They nest: a device holds an environment, which holds others.

## Artifacts

<!-- picture: uml/deployment-artifacts -->
```wombat
diagram uml deployment "Artifacts"
node server "Server"
artifact app "app.jar" <<executable>>
artifact conf "app.yml" <<file>>
app ..> server <<deploy>>
conf ..> server <<deploy>>
```

![Two artifacts, app.jar «executable» and app.yml «file», each with a dashed arrow «deploy» to the node Server](../img/uml/deployment-artifacts.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bY5LDsMgDET3nMLyATgBQuoZegIHTEXEx3JI1dy-amjVTVazeG9GEzM9lCrstUBkKf2o3AbgTUdOFMaGpvXIsLE-WQHvZ6KhLwcSASQRu5IiOMcvDvugpbD3fyv0lqZ21PLRUp6CCFjrf_POzQ_em7Nxjd4&name=uml-deployment-artifacts)

An artifact goes on a node in one of two ways: inside its block, or outside it with `..>` and `<<deploy>>`. A keyword says what kind of file it is: `<<executable>>`, `<<library>>`, `<<file>>`, `<<script>>`, `<<document>>`.

## Manifestation

<!-- picture: uml/deployment-manifest -->
```wombat
diagram uml deployment "Manifestation"
package shop {
  component Orders
}
artifact jar "orders.jar"
jar ..> Orders <<manifest>>
```

![The artifact orders.jar with a dashed arrow «manifest» to the component Orders, inside the package shop](../img/uml/deployment-manifest.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=LczBCcMwDEbhu6YQHsATBG9QOsOPraROI8vI7qGU7l5Scn18vFKxOZRfenCRfthbpU0ON7S6ypiY1VqgjvzEJjwe1vlDzNm0Wzvp3Yv4oC_BZ12RJ-9wDvbPcYcHOkOM6aK8LHrdU6If&name=uml-deployment-manifest)

A component is not deployed directly: an artifact is its file, and the artifact is deployed. `jar ..> Orders <<manifest>>` says that `orders.jar` is the file of the component `Orders`.

## Instances

<!-- picture: uml/deployment-instances -->
```wombat
diagram uml deployment "Two servers"
node s1 : Server
node s2 : Server
node lb : LoadBalancer
lb -- s1
lb -- s2
```

![A node lb : LoadBalancer linked to two nodes, s1 : Server and s2 : Server; all three names are underlined](../img/uml/deployment-instances.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=S8lMTC9KzFUozc1RSEktyMmvzE3NK1FQCinPVyhOLSpLLSpW4srLT0lVKDZUsFIIBgtBBYzQBHKSFKwUfPITU5wScxLzklOLuHKSFHR1FYoNYQwjLgA&name=uml-deployment-instances)

`node s1 "…"` is a kind of node; `node s1 : Server` is one real machine, an **instance**, and its name is underlined.

## Communication paths

<!-- picture: uml/deployment-paths -->
```wombat
diagram uml deployment "Paths"
device pc "PC"
node web "Web server"
node db "Database"
pc "*" -- "1" web : HTTPS
web -- db <<protocol>> : TCP/IP
```

![The device PC linked to the Web server with * and 1 at the ends and HTTPS; the Web server linked to the Database with «protocol» TCP/IP](../img/uml/deployment-paths.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=LYsxC8IwFAb3_IqPNwpBXEvpUgfdAgacX5KHFpKmJLHiv5eI23HchYUfhRNeKSLIFvMnydpAhtuzkgqyL16weZCZSa05CN7iQHdxqFJ2KX8bHOjMjR1XIdWHA0Fr0Il-x4CLteamOmvd83HcSm7Z5zhNGGBnc7wa9QU&name=uml-deployment-paths)

A communication path takes multiplicities (`"*"` many PCs, `"1"` one server), a name and a keyword, like an association.

## Many containers, written short

<!-- picture: uml/deployment-containers -->
```wombat
diagram uml deployment "Containers"
device browser "Browser"
node host "Docker host" {
  environment web "Node 20" { artifact site "site" <<container>> }
  environment rt "Node 20" { artifact realtime "realtime-service" <<container>> }
  environment pg "PostgreSQL 16" { artifact data "orders-db" <<container>> }
}
browser -- site : HTTPS
browser -- realtime : WebSocket
site -- data : SQL
realtime -- data : SQL
```

![A Docker host with three execution environments, each holding one container: site, realtime-service and orders-db. The browser has a line to site and one to realtime-service; both of them have a line to orders-db](../img/uml/deployment-containers.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=hZAxa8NADIX3-xUP7Qdphw4mZEg7dAglwYHMZ5_qHrHvgk5NKCH_PdjGoWkLXYQkHt97kg-uEdfhs2vh-dCmr46jgp5TVBciSybj-RhqRiXplFlAy7EhE5NnfKSsoJdU71mGgXA2AMdjkBQH2okr0FsvfpwRznCi4d3VihyUQX0lzOf15LlY4PIDIfo3Qdi1GjoGTZ3NLH3e_4iHBrROWRvhcrPCw9Md1zt1oCSeJVtf_YZdzPQPa8c7Crxut-vy-_6WrsCOq7L_kZpBbO1oUaDcrMxNd7--Ag&name=uml-deployment-containers)

A system of many containers has many environments with one artifact each. Two things keep the file short:

- **A block on one line:** `environment rt "Node 20" { artifact realtime "realtime-service" <<container>> }`. It is the same as the block written on three lines.
- **The lines use the name of the artifact:** `browser -- realtime` goes to the container itself, inside its environment, so the line says which program the network reaches. Strictly, a communication path joins nodes (`browser -- rt`); both are drawn, choose what the reader needs.

## Notes, styles and hints

<!-- picture: uml/deployment-hints -->
```wombat
diagram uml deployment "Hints" frame=on
style cloud fill=#e8f4ff
node web "Web" style=cloud
node app "App" style=cloud
node db "DB"
node backup "Backup"
web -- app
app -- db
app -- backup
rank same db backup
place backup right of db
align web app db
note "Copied every night." on backup
```

![The UML frame around Web, App and DB in a straight column, the first two light blue; Backup beside DB, with a note tied to it](../img/uml/deployment-hints.svg)

[▶ Open in the studio](https://brlebtag.github.io/Wombat/#code=bY67csMgEEV7vuLOupYrF25UREnhP3ANYlEYw8Ig5Iz-PgOyU6Xaxz17Zq3XS9ERWwywnEPaI0sF3bzUleCKjjwmUWvdA2MOabNwPoTxxFd3cU5JsowfNqA7G0Lnxs4dkc4Z9JHzP5E1oK-JjsHo-bFl0NQrqaYchnaummIYYM27O1hVtDyw6thNr10Oev6TFb98VyTXT4NfpD_aJNYoSZVBnyl7tuAnlx3S-DMhyVv3Cw&name=uml-deployment-hints)

A node with a block goes in `place` and `rank same` too, and moves whole: `place backup below server`. See [place with a group](../free/layout.md#place-with-a-group).

## Everything on one table

| Written | What it is |
|---|---|
| `node n "Name"`, `device d`, `environment e` | the kinds of node |
| `node s1 : Server` | an instance |
| `node n { artifact a "a.jar" }` | an artifact deployed on a node |
| `a ..> n <<deploy>>` | the same, drawn outside |
| `a ..> C <<manifest>>` | the artifact is the file of a component |
| `n1 "*" -- "1" n2 : HTTPS` | a communication path |
| `environment e "Node 20" { artifact a "a" }` | a block on one line |
| `component`, `package` | the components that artifacts manifest |

## What Wombat checks

<!-- expect: error: a component is not deployed on a node directly -->
```wombat
diagram uml deployment
node server {
  component Orders
}
```

```text
error: a component is not deployed on a node directly: an artifact manifests it. Write an artifact inside server (artifact orders.jar), and the line orders.jar ..> Orders <<manifest>>.
```

<!-- expect: error: «deploy» goes from an artifact -->
```wombat
diagram uml deployment
node s
artifact a
s ..> a <<deploy>>
```

```text
error: «deploy» goes from an artifact to a node, a device or an execution environment: shop.war ..> server <<deploy>>
```

And also: a node holds nodes, devices, execution environments and artifacts.

Next: [composite structure diagrams](composite.md).
