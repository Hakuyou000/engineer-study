# 用語集 コンテナと Kubernetes

## コンテナの仕組み

### コンテナ
別名: コンテナ型
試験: Docker、K8s、SC、LinuC102v11
要約: アプリと必要なものをまとめ、ほかと分けた環境で動かす仕組みです。
アプリと、その動作に必要なライブラリや設定をまとめ、ほかから分離して動かす仕組みです。ホストのカーネルを共有するので、仮想マシンより軽く、すぐに起動します。
例: `docker run -d -p 8080:80 nginx:1.27`
注意: ホストのカーネルを共有するので、VM より軽い代わりに分離は弱いです。
関連: イメージ、namespace、cgroups、仮想マシン

### namespace
別名: 名前空間(Linux)
読み: ネームスペース
試験: Docker
要約: プロセスから見える範囲(PID、ネットワーク、マウントなど)を分けるカーネルの機能です。
Linux のカーネルの機能で、プロセスごとに見えるもの(プロセスの一覧、ネットワーク、ファイルシステム、ホスト名)を分けます。コンテナの分離の土台です。Kubernetes の Namespace とは別のものです。
例: PID、NET、MNT、UTS、IPC、USER の namespace、`lsns`
注意: Kubernetes の Namespace(リソースの区切り)とは別のものです。
関連: コンテナ、cgroups

### cgroups
別名: コントロールグループ
読み: シーグループ、シーグループス
試験: Docker、K8s
要約: プロセスが使える CPU やメモリの量を制限するカーネルの機能です。
Linux のカーネルの機能で、プロセスが使える CPU やメモリの量を制限します。コンテナの資源の上限は、これで実現されています。
例: `docker run --memory 512m --cpus 1`、Kubernetes の limits
注意: メモリの上限を超えると、カーネルの OOM killer がプロセスを強制終了します。
関連: コンテナ、namespace、limits

### OCI
別名: Open Container Initiative
試験: Docker
要約: コンテナのイメージと実行の形式を決めた、業界の標準です。
コンテナのイメージの形式と、ランタイムの標準を決めている団体と規格です。この規格のおかげで、Docker で作ったイメージを Kubernetes や Podman でも使えます。
例: OCI イメージ、OCI ランタイム(runc)
注意: 標準があるので、Docker で作ったイメージを containerd や Podman でも動かせます。
関連: イメージ

### containerd
別名: runc
読み: コンテナディー
試験: Docker、K8s
要約: コンテナを動かす、業界標準のランタイムです。
コンテナを実際に動かすランタイムです。containerd がイメージとコンテナの管理をし、runc が namespace と cgroups を設定してプロセスを起動します。Kubernetes は CRI を通して containerd を使います。
例: Docker の裏側、Kubernetes の CRI のランタイム、`crictl ps`
注意: Kubernetes は Docker を通さず、containerd を直接使います(dockershim は v1.24 で削除)。
関連: CRI、Docker デーモン

### rootless モード
別名: rootless
試験: Docker
要約: root ではないユーザーで、Docker のデーモンとコンテナを動かす形です。
Docker デーモンを root 以外のユーザーで動かす方式です。コンテナから抜け出されても、ホストの root を取られません。
例: `dockerd-rootless-setuptool.sh install`、Podman は既定で rootless
注意: 1024 未満のポートでの待ち受けなど、一部の機能に制限があります。
関連: root、Docker デーモン

### OverlayFS
別名: overlay2、ユニオンファイルシステム
試験: LinuC201、Docker
要約: 複数の層を重ねて、1 つのファイルシステムに見せる仕組みです。
読み取り専用の下の層(イメージのレイヤー)と、書き込める上の層を重ねます。Docker の既定の保存の方式(ストレージドライバー)は overlay2 です。下の層のファイルを変えると、上の層にコピーされてから変わります(コピーオンライト)。
例: `docker info | grep -i 'storage driver'`、`/var/lib/docker/overlay2/`
注意: コンテナを消すと、上の書き込める層の変更も消えます。
関連: レイヤー、イメージ、コンテナ

### nsenter
別名: unshare、lsns
試験: LinuC201
要約: 名前空間を調べたり、入ったり、新しく作ったりするコマンドです。
`lsns` は名前空間の一覧、`nsenter` は動いているプロセスの名前空間に入って実行、`unshare` は新しい名前空間でプログラムを起動します。
例: `lsns`、`sudo nsenter --target 1234 --net ip addr`、`sudo unshare --uts --fork bash`
注意: コンテナの中に入れる道具がないときも、`nsenter` ならホスト側から、コンテナの名前空間に入れます。
関連: namespace、コンテナ

### LXC
別名: Linux Containers
試験: LinuC3PS
要約: namespace と cgroups を使って、OS 1 台ぶんのように見えるコンテナを作る Linux の道具です。
Linux のカーネルの機能だけでコンテナを作る、ユーザー空間の道具とライブラリです。アプリ 1 つではなく、OS 全体が入った「システムコンテナ」を作る使い方が中心です。
例: `lxc-create`、`lxc-start`、`lxc-attach`、`lxc-ls`
注意: LXD の `lxc` コマンドと、LXC の `lxc-` で始まるコマンドは別のものです。
関連: namespace、cgroups、LXD

### LXD
試験: LinuC3PS
要約: LXC の上に作られた、API で管理するコンテナと仮想マシンの管理ツールです。
LXC を使って、システムコンテナと仮想マシンを REST API とコマンドで管理します。イメージの取得、ストレージ、ネットワークの管理も LXD が行います。
例: `lxc launch ubuntu:24.04 c1`、`lxc list`
注意: LXD のクライアントのコマンド名は `lxc` です。LXC の `lxc-` 系のコマンドとは別です。
関連: LXC、Incus

### Incus
試験: LinuC3PS
要約: LXD から分かれてできた、コミュニティで開発されているコンテナと仮想マシンの管理ツールです。
LXD の開発元が方針を変えた後に、コミュニティが LXD をもとに作りました。使い方は LXD とよく似ていて、コマンド名は `incus` です。
例: `incus launch images:debian/12 c1`、`incus list`
注意: LXD とは別のプロジェクトです。コマンド名が違うので、`lxc` と `incus` を取り違えないようにします。
関連: LXD、LXC

### コンテナランタイム
別名: 高レベルランタイム、低レベルランタイム
試験: LinuC3PS
要約: コンテナを動かすソフトウェアです。イメージ管理までする高レベルと、プロセスを起動する低レベルに分かれます。
高レベルランタイム(containerd、CRI-O)は、イメージの取得と保存、コンテナの管理を行い、実際の起動を低レベルランタイムに任せます。低レベルランタイム(runc、crun、gVisor、Kata Containers)は、OCI の規格に沿って namespace と cgroups を設定し、プロセスを起動します。
例: containerd が runc を呼び出す、`docker info` の `Runtimes` の行
注意: Kubernetes が使うのは CRI を話せる高レベルランタイムです。低レベルランタイムは、その下から呼ばれます。
関連: containerd、CRI、OCI

### CRI-O
試験: LinuC3PS
要約: Kubernetes のために作られた、軽い高レベルランタイムです。
Kubernetes の CRI を実装し、イメージの取得とコンテナの管理を行う高レベルランタイムです。Kubernetes に必要な機能に絞ってあります。実際の起動は runc や crun などに任せます。
例: `crictl --runtime-endpoint unix:///var/run/crio/crio.sock ps`、`/etc/crio/crio.conf`
注意: Kubernetes 専用です。`docker` コマンドのような単体の使い方は想定されていません。
関連: CRI、containerd、コンテナランタイム

### crun
試験: LinuC3PS
要約: C 言語で書かれた、軽くて速い低レベルランタイムです。
OCI のランタイムの規格を実装した低レベルランタイムです。runc は Go 言語で書かれ、crun は C 言語で書かれています。起動が速く、メモリが少なくて済みます。
例: `podman --runtime /usr/bin/crun run …`
注意: runc と同じ OCI のランタイムなので、同じイメージが動きます。ただし、機能に細かい違いがあります。
関連: コンテナランタイム、OCI

### gVisor
別名: runsc
試験: LinuC3PS
要約: アプリのシステムコールを、ユーザー空間の専用カーネルで受け止める、隔離を強めた低レベルランタイムです。
コンテナ内のシステムコールをホストのカーネルに直接渡さず、gVisor の Sentry が受け止めます。ホストのカーネルに届く呼び出しが減るので、カーネルの脆弱性を突かれにくくなります。代わりに、性能が下がる場面があります。
例: `docker run --runtime=runsc nginx`(daemon.json に runsc の登録が要る)
注意: 仮想マシンではありません。ゲストの OS を丸ごと動かす Kata Containers とは仕組みが違います。
関連: Kata Containers、コンテナランタイム

### Kata Containers
別名: kata-containers
試験: LinuC3PS
要約: コンテナごとに小さな仮想マシンを作って動かす、隔離の強い低レベルランタイムです。
コンテナや Pod ごとに、専用のカーネルを持つ軽い仮想マシンを起動し、その中でコンテナを動かします。ホストのカーネルを共有しないので隔離が強くなります。ハードウェアの仮想化支援が必要で、起動は普通のコンテナより遅くなります。
例: containerd のランタイムとして `io.containerd.kata.v2` を指定する
注意: 使うホストで、CPU の仮想化機能(VT-x、AMD-V)が有効なことが前提です。
関連: gVisor、コンテナランタイム

### no-new-privileges
試験: LinuC3SS
要約: setuid のプログラムなどで、起動時より多い権限を得られなくするオプションです。
`--security-opt no-new-privileges` を付けると、コンテナの中のプロセスは、実行する先のプログラムが setuid でも、権限を上げられなくなります。権限を上げる攻撃を防ぎます。
例: `docker run --security-opt no-new-privileges alpine id`
注意: sudo のように、権限を上げることが目的のプログラムは、コンテナの中で動かなくなります。
関連: ケーパビリティ、SUID、seccomp

### container_t
別名: container_file_t
試験: LinuC3SS
要約: SELinux で、コンテナのプロセスに付くタイプ(ラベル)です。
SELinux が有効なホストでは、コンテナのプロセスは `container_t` で動き、`container_file_t` のラベルが付いたファイルだけに触れます。ホストのディレクトリをマウントするときは、`:z` か `:Z` でラベルを付け替えます。
例: `ps -eZ | grep container_t`、`ls -Zd /srv/data`、`-v /srv/data:/data:Z`
注意: `:Z` は実際にホストのディレクトリのラベルを書き換えるので、`/home` や `/etc` には付けません。
関連: SELinux、seccomp

### User namespace
別名: ユーザー名前空間
試験: LinuC3SS、Docker
要約: コンテナの中の UID と GID を、ホストの別の番号に対応づけるカーネルの機能です。
Rootless モードの土台です。コンテナの中の root(UID 0)を、ホストでは一般ユーザーに対応づけます。対応は `/proc/self/uid_map` で見えます。
例: `cat /proc/self/uid_map`、`podman unshare cat /proc/self/uid_map`
注意: コンテナの UID 1000 は、ホストでは別の番号(subuid の範囲の中)に見えるので、バインドマウントで所有者がずれます。
関連: namespace、rootless モード、subuid と subgid

### subuid と subgid
別名: /etc/subuid、/etc/subgid
試験: LinuC3SS、Docker
要約: 一般ユーザーが、コンテナの UID と GID に使ってよいホストの番号の範囲を書くファイルです。
書式は `ユーザー名:開始:個数` で、Rootless には 65536 個以上の範囲が要ります。範囲は人ごとに重ならないようにします。足すには `usermod --add-subuids` と `--add-subgids` を使います。
例: `alice:100000:65536`、`grep '^alice:' /etc/subuid /etc/subgid`
注意: 範囲を変えた後、Podman は `podman system migrate` を実行します。
関連: User namespace、newuidmap と newgidmap、rootless モード

### newuidmap と newgidmap
別名: newuidmap、newgidmap
試験: LinuC3SS、Docker
要約: 一般ユーザーに代わって、UID と GID の対応を作る setuid のプログラムです。
`/etc/subuid` と `/etc/subgid` の範囲を読み、User namespace に UID と GID の対応を書き込みます。Debian 系は `uidmap` パッケージに入っています。
例: `ls -l /usr/bin/newuidmap /usr/bin/newgidmap`、`sudo apt install uidmap`
注意: setuid が外れていたり、入っていなかったりすると、Rootless の準備が失敗します。
関連: subuid と subgid、User namespace

### Podman
読み: ポッドマン
試験: LinuC3SS、Docker
要約: デーモンなしで、一般ユーザーのままコンテナを動かせる、Docker 互換のコマンドです。
Red Hat 系(RHEL、AlmaLinux)の標準のコンテナの道具です。`docker` とほぼ同じ引数が使え、既定で Rootless です。サービスにするときは、Quadlet か `systemctl --user` を使います。
例: `podman run --rm -it docker.io/library/nginx:1.27`、`podman info | grep -i rootless`
注意: Docker の Rootless と Podman の Rootless は別のものです。ソケットの場所も設定も違います。
関連: rootless モード、User namespace

### Docker Desktop
読み: ドッカーデスクトップ
試験: Docker
要約: Windows や macOS で Docker を使うための、アプリ一式です。
Linux のカーネルがない OS でコンテナを動かすため、内部で小さな Linux の仮想マシンを動かします。Docker のコマンドと画面の操作がまとまっています。
例: Windows の PC に入れて、`docker run hello-world` を試します。
注意: コンテナは仮想マシンの中の Linux カーネルで動くので、PC の OS のカーネルは使いません。
関連: Docker、コンテナ

### 書き込み層
別名: コンテナ層、writable layer
試験: Docker
要約: コンテナごとに、イメージの上に重なる書き込み用の層です。
コンテナの中でファイルを作ったり変えたりすると、この層に書かれます。イメージの層は読み取り専用のままです。コンテナを消すと、この層も消えます。
例: `docker ps -s` で、コンテナごとの書き込み層の大きさが分かります。
注意: 残したいデータは書き込み層に置かず、ボリュームに置きます。
関連: レイヤー、ボリューム、OverlayFS

## Docker

### Docker
読み: ドッカー
試験: Docker、LinuC102v11
要約: コンテナのイメージを作り、配り、動かすための道具です。
コンテナのイメージを作り、配り、動かすための道具です。`docker` コマンド(クライアント)が、Docker デーモン(dockerd)に命令を送ります。
例: `docker build`、`docker run`、`docker push`
注意: Docker Desktop は、大きな会社(250 人以上か年間売上 1,000 万ドル以上)の仕事では有料です。
関連: コンテナ、イメージ、Docker デーモン

### Docker デーモン
別名: dockerd、Docker Engine
試験: Docker
要約: コンテナの作成と実行を受け持つ、裏で動くプログラムです(dockerd)。
イメージ、コンテナ、ネットワーク、ボリュームを管理する、Docker の本体のプロセスです。`/var/run/docker.sock` で命令を受けます。このソケットを触れると、ホストの root と同じことができます。
例: `docker version` の Server の欄、`/var/run/docker.sock`
注意: docker のソケットに触れる人は root と同じ権限を持つので、`docker` グループに入れる人を絞ります。
関連: Docker、containerd

### イメージ
別名: コンテナイメージ
試験: Docker、K8s、SC
要約: コンテナの元になる、読み取り専用のひな形です。
コンテナを作るための、読み取り専用のひな形です。複数のレイヤーが重なってできています。1 つのイメージから、いくつでもコンテナを作れます。
例: `nginx:1.27`、`docker images`、`docker pull`
注意: イメージを変えても、動いているコンテナには反映されません。作り直します。
関連: レイヤー、Dockerfile、レジストリ、タグ

### レイヤー
別名: 層
試験: Docker
要約: イメージを作る、重ねられた差分の層です。
イメージを作る、変更の差分の層です。Dockerfile の命令ごとに作られ、同じ層は共有され、ビルドのキャッシュにも使われます。前の層に入ったファイルは、後の層で消しても大きさが減りません。
例: Dockerfile の `RUN`、`COPY`、`ADD` がそれぞれ層になる、`docker history`
注意: 後の層でファイルを消しても、前の層には残るので、秘密情報は入れません。
関連: イメージ、ビルドキャッシュ

### Dockerfile
読み: ドッカーファイル
試験: Docker
要約: イメージの作り方を書いたファイルです。
イメージの作り方を書いたファイルです。`FROM`(元のイメージ)、`RUN`(コマンドの実行)、`COPY`(ファイルの追加)、`CMD`(起動のコマンド)などの命令を並べます。
例: `FROM python:3.13-slim`、`COPY`、`RUN pip install …`、`CMD ["python", "app.py"]`
注意: 変わりにくいもの(依存関係)を先に、変わりやすいもの(ソースコード)を後に書くとキャッシュが効きます。
関連: イメージ、マルチステージビルド、ビルドキャッシュ

### ENTRYPOINT
別名: CMD
試験: Docker
要約: コンテナが起動するときに必ず実行するコマンドです。
コンテナが起動したときに実行するコマンドを決める Dockerfile の命令です。両方書くと、ENTRYPOINT がコマンド、CMD が既定の引数になります。`docker run` の後ろに書いた引数は CMD を置き換えます。
例: `ENTRYPOINT ["/app/server"]` と `CMD ["--port", "8080"]`
注意: CMD は既定の引数で、`docker run イメージ 引数` で上書きされます。ENTRYPOINT は `--entrypoint` でしか変わりません。
関連: Dockerfile、PID 1

### ビルドコンテキスト
別名: .dockerignore
試験: Docker
要約: `docker build` のときにデーモンに送るファイルの集まりです。
`docker build` に渡すディレクトリで、`COPY` できるファイルの範囲です。`.dockerignore` に書いたものは送られないので、秘密のファイルを入れず、ビルドも速くできます。
例: `docker build -t app .`(最後の `.` がコンテキスト)、`.dockerignore`
注意: `.dockerignore` を書かないと、`.git` や `.env` まで送られ、イメージに入ることがあります。
関連: Dockerfile

### ビルドキャッシュ
試験: Docker
要約: 前のビルドの層を再利用して、ビルドを速くする仕組みです。
前のビルドの層を再利用して、ビルドを速くする仕組みです。ある命令の内容や入力が変わると、それより後の命令はキャッシュが使えなくなるので、変わりにくいものを先に書きます。
例: `RUN --mount=type=cache,target=/root/.cache/pip`、`--cache-from`、`--cache-to`
注意: ある層が変わると、それより後の層はすべて作り直しになります。
関連: レイヤー、Dockerfile

### マルチステージビルド
別名: COPY --from
試験: Docker
要約: ビルド用と実行用の段階を分けて、小さなイメージを作る方法です。
1 つの Dockerfile に複数の `FROM` を書き、ビルドに使う道具は最終のイメージに入れず、できたものだけをコピーする方法です。イメージが小さくなり、脆弱性も減ります。
例: `FROM golang:1.23 AS build` → `FROM gcr.io/distroless/static` に `COPY --from=build`
注意: コンパイラーやソースコードを実行用のイメージに入れないので、小さく安全になります。
関連: Dockerfile、distroless

### distroless
試験: Docker
要約: シェルやパッケージ管理を入れない、最小の実行用のイメージです。
シェルもパッケージマネージャーも入れず、アプリの実行に必要なものだけを入れた、とても小さいベースイメージです。攻撃に使えるものが少なく安全ですが、中に入って調べにくくなります。
例: `gcr.io/distroless/static`、`gcr.io/distroless/python3`
注意: シェルがないので `docker exec … sh` はできません。調べるときはデバッグ用のコンテナを使います。
関連: マルチステージビルド

### ポートの公開
別名: -p、EXPOSE、docker port
試験: Docker、SC、LinuC102v11
要約: コンテナのポートを、ホストのポートにつないで外から届くようにすることです。
`docker run -p 8080:80` のように、ホストのポートをコンテナのポートにつなぐことです。Dockerfile の `EXPOSE` は説明の印だけで、公開はしません。
例: `-p 8080:80`(ホスト:コンテナ)、`-p 127.0.0.1:8080:80`
注意: `EXPOSE` は記録だけで、公開はしません。
関連: ポート番号

### bridge ネットワーク
別名: ユーザー定義ネットワーク、docker0
試験: Docker
要約: Docker の既定の、ホストの中の仮想のネットワークです。
1 台のホストの中で、コンテナ同士をつなぐ Docker のネットワークです。自分で作ったネットワーク(ユーザー定義)では、コンテナの名前で相手を引けます。既定の bridge(docker0)では引けません。
例: `docker network create app-net`、`--network app-net`
注意: 既定の bridge では名前で互いを引けません。ユーザー定義のネットワークを作ると、コンテナ名で通信できます。
関連: Docker Compose

### ボリューム
別名: 名前付きボリューム、docker volume、docker volume create、docker volume ls、docker volume inspect、docker volume rm
試験: Docker、K8s、SC
要約: コンテナが消えても残る、データの保存場所です。
コンテナを消しても残る、データの置き場所です。Docker では名前付きボリュームやバインドマウント、Kubernetes では emptyDir や PVC などを使います。
例: `docker volume create pgdata`、`-v pgdata:/var/lib/postgresql/data`
注意: `docker system prune` ではボリュームは消えません。`docker compose down -v` は消します。
関連: バインドマウント、PVC

### バインドマウント
試験: Docker
要約: ホストのディレクトリを、コンテナの中に見せる方法です。
ホストのディレクトリやファイルを、そのままコンテナの中に見せる仕組みです。開発でソースコードをすぐ反映するのに便利ですが、ファイルの持ち主(UID)の違いに注意します。
例: `-v ./src:/app/src`、`--mount type=bind,source=…,target=…`
注意: ファイルの所有者はホストの UID のままなので、権限の不一致で書けないことがあります。
関連: ボリューム

### tmpfs
試験: Docker、LinuC101v11
要約: メモリの上に作る、一時的な保存場所です。
メモリの上に置く、一時的なファイルの置き場所です。コンテナが止まると消えます。ディスクに書きたくないデータに使います。
例: `docker run --tmpfs /tmp`、`--read-only` と組み合わせる
注意: コンテナが止まると中身は消えます。
関連: ボリューム

### ロギングドライバー
別名: json-file、awslogs、max-size、max-file
試験: Docker
要約: コンテナの標準出力のログを、どこに送るかを決める設定です。
コンテナのログの保存先や形式を決める仕組みです。既定の json-file はホストのファイルに書きますが、そのままでは増え続けるので、`max-size` と `max-file` で上限を決めます。
例: `json-file`(既定)、`local`、`awslogs`、`--log-opt max-size=10m`
注意: json-file は既定でローテーションしないので、`max-size` を決めないとディスクを使い切ります。
関連: ログローテーション、標準出力

### 再起動ポリシー
別名: --restart、unless-stopped
試験: Docker
要約: コンテナが止まったときに、自動で起動し直すかの設定です。
コンテナが止まったときに、自動で起動し直すかの設定です。`no`、`on-failure`、`always`、`unless-stopped`(手で止めたものは起動しない)があります。
例: `--restart unless-stopped`、`always`、`on-failure:3`
注意: `docker stop` で止めたものは、`unless-stopped` ならデーモンの再起動の後も止まったままです。
関連: Docker デーモン

### Docker Compose
別名: Compose、compose.yaml
読み: ドッカーコンポーズ
試験: Docker
要約: 複数のコンテナを、1 つの YAML で定義してまとめて動かす道具です。
複数のコンテナ(Web、データベースなど)の構成を `compose.yaml` に書き、`docker compose up` でまとめて起動する道具です。サービスの名前で、互いに通信できます。
例: `docker compose up -d`、`docker compose down`、`depends_on`、`develop.watch`
注意: 先頭の `version:` は不要です。サービス同士はサービス名で通信します。
関連: Docker、YAML

### docker exec
別名: docker attach
試験: LinuC201、Docker
要約: 動いているコンテナの中で、新しいコマンドを実行します。
`docker exec -it コンテナ sh` で、コンテナの中のシェルに入れます。`docker attach` は、新しいプロセスを作らず、コンテナの最初のプロセス(PID 1)の入出力につなぎます。
例: `docker exec -it web sh`、`docker attach web`
注意: `docker attach` で `Ctrl+C` を押すと、コンテナが止まることがあります。抜けるときは `Ctrl+P`、`Ctrl+Q` です。
関連: コンテナ、PID 1

### docker stop
別名: docker kill
試験: LinuC201、Docker
要約: 動いているコンテナを止めます。
`docker stop` は、先に SIGTERM を送り、既定の 10 秒待っても終わらないときに SIGKILL を送ります。`docker kill` は、すぐに SIGKILL を送ります。
例: `docker stop web`、`docker stop -t 30 web`、`docker kill web`
注意: SIGKILL は後片付けができないので、ふだんは `docker stop` を使います。
関連: シグナル、コンテナ

### docker pause
別名: docker unpause
試験: LinuC201
要約: コンテナのプロセスを、メモリを残したまま一時停止します。
cgroups の freezer の機能で、コンテナ内のすべてのプロセスを止めます。`docker unpause` で再開します。
例: `docker pause batch`、`docker unpause batch`
注意: プロセスは終了しないので、`docker stop` とは違います。
関連: cgroups、コンテナ

### docker stats
試験: LinuC201、Docker
要約: コンテナごとの CPU、メモリなどの使用量を、リアルタイムで表示します。
動いているコンテナごとに、CPU の使用率、メモリの使用量と上限、ネットワークとディスクの入出力を表示します。
例: `docker stats`、`docker stats --no-stream`
注意: 止まっているコンテナは表示されません。1 回だけ表示するときは `--no-stream` を付けます。
関連: cgroups、コンテナ

### docker commit
試験: LinuC201、Docker
要約: 動かしたコンテナの今の状態を、新しいイメージにします。
手作業で変えた内容も含めて、イメージにできます。ただし、何を変えたかが記録に残らず、作り直せません。
例: `docker commit -m "add config" web web:v2`
注意: ふつうは、Dockerfile を書いて `docker build` で作ります。
関連: イメージ、Dockerfile、コンテナ

### docker import
別名: docker export
試験: LinuC201、Docker
要約: tar のファイルから、新しいイメージを作ります。
`docker export` は、コンテナのファイルシステムを tar にします。`docker import` は、その tar から、1 つのレイヤーのイメージを作ります。
例: `docker export web > web.tar`、`docker import web.tar myapp:1.0`
注意: レイヤーの履歴とタグは引き継がれません。引き継ぐには、`docker save` と `docker load` を使います。
関連: イメージ、レイヤー

### docker save
別名: docker load
試験: LinuC201、Docker
要約: イメージを、レイヤーとタグごと tar のファイルにして、持ち運びます。
`docker save` は、イメージを tar にします。`docker load` は、その tar からイメージを読み込みます。レジストリを使えない環境に、イメージを渡すときに使います。
例: `docker save -o app.tar myapp:1.0`、`docker load -i app.tar`
注意: `docker export` と `docker import` は、コンテナのファイルシステムだけを扱う、別のコマンドです。
関連: イメージ、レジストリ、レイヤー

### macvlan
試験: LinuC201、Docker
要約: コンテナを、ホストと同じ LAN に、専用のアドレスで参加させるネットワークです。
コンテナごとに、専用の MAC アドレスと IP アドレスを持たせ、ホストの NIC の先の LAN につなぎます。ポートの割り当て(`-p`)は要りません。
例: `docker network create -d macvlan --subnet 192.168.1.0/24 --gateway 192.168.1.1 -o parent=eth0 lan`
注意: 既定では、ホスト自身とコンテナは、直接通信できません。
関連: bridge ネットワーク、ポートの公開、コンテナ

### daemon.json
別名: /etc/docker/daemon.json
試験: LinuC3PS、Docker
要約: Docker デーモンの設定を JSON で書くファイルです。
Linux では `/etc/docker/daemon.json` に置きます。ロギングドライバー、データの置き場(`data-root`)、レジストリミラー、追加のランタイムなどを決めます。変更を反映するには、多くの場合デーモンの再起動が必要です。
例: `{"log-driver": "journald"}`、`dockerd --validate`
注意: JSON の書き方を間違えると、デーモンが起動しません。`hosts` を書くと、systemd の起動オプションの `-H` と衝突して起動に失敗することもあります。
関連: Docker デーモン、ロギングドライバー

### docker inspect
試験: LinuC3PS、Docker
要約: コンテナ、イメージ、ネットワーク、ボリュームの詳しい情報を JSON で表示するコマンドです。
IP アドレス、マウント、環境変数、終了コード、OOM の有無などが分かります。`--format` に Go のテンプレートを渡すと、必要な項目だけを取り出せます。
例: `docker inspect -f '{{.State.ExitCode}}' web`
注意: 同じ名前のコンテナとイメージがあるときは、`--type container` で種類を指定します。
関連: コンテナ、イメージ

### docker system prune
試験: LinuC3PS、Docker
要約: 使っていないコンテナ、ネットワーク、イメージ、ビルドキャッシュをまとめて消すコマンドです。
止まったコンテナ、使われていないネットワーク、名前のないイメージ、使われていないビルドキャッシュを消します。ボリュームは `--volumes` を付けたときだけ消えます。`-a` を付けると、使われていないイメージも全部消します。
例: `docker system prune -f`、`docker system prune -a --volumes`
注意: 本番のホストでは、何が消えるかを確かめてから使います。`--volumes` ではデータが消えます。
関連: ボリューム、イメージ

### docker logs
試験: LinuC3PS、Docker
要約: コンテナが標準出力と標準エラー出力に出した内容を、表示するコマンドです。
`-f` で続けて表示し、`--tail` で最後の行数、`--since` で期間を絞れます。Docker 20.10 以降は、json-file と local 以外のロギングドライバーでも、手元に残す写し(デュアルロギング)から読めます。
例: `docker logs -f --tail 100 web`、`docker logs --since 10m web`
注意: アプリケーションがファイルに書くログは、このコマンドでは見えません。標準出力に出すか、ボリュームを使います。
関連: Docker、ロギングドライバー

### docker info
試験: LinuC3PS
要約: Docker のデーモンの設定と状態を、まとめて表示するコマンドです。
ストレージドライバー、cgroup の版、使えるランタイム、コンテナとイメージの数などが分かります。環境の確認や、不具合の調査の最初に使います。
例: `docker info`、`docker info --format '{{.Driver}}'`
注意: `docker inspect` は、コンテナやイメージ個別の情報です。`docker info` はデーモン全体です。
関連: Docker デーモン、docker inspect

### docker history
試験: LinuC3PS、Docker
要約: イメージの層(レイヤー)ごとの、作った命令と大きさを表示するコマンドです。
どの命令で、どれだけ大きくなったかが分かります。イメージが大きくなった原因を探すときに使います。
例: `docker history nginx:1.27`、`docker history --no-trunc myapp`
注意: ビルド時に渡した秘密の値が、命令に残っていないかも確かめられます。
関連: レイヤー、Dockerfile、イメージ

### docker image prune
試験: LinuC3PS、Docker
要約: 使っていないイメージを、まとめて消すコマンドです。
既定では、タグのないイメージ(dangling)だけを消します。`-a` を付けると、どのコンテナからも使われていないイメージをすべて消します。
例: `docker image prune`、`docker image prune -a`
注意: `-a` は、あとで使うつもりのイメージも消します。再び取得するのに時間がかかります。
関連: docker system prune、docker builder prune

### docker builder prune
試験: LinuC3PS
要約: イメージを作るときのキャッシュ(ビルドキャッシュ)を消すコマンドです。
ビルドを繰り返すと、キャッシュが溜まって、ディスクを使います。消すと、次のビルドは、最初から作り直しになるので、時間がかかります。
例: `docker builder prune`、`docker builder prune -a`
注意: イメージ自体は消えません。消えるのは、ビルドの途中のキャッシュです。
関連: ビルドキャッシュ、docker image prune

### docker cp
試験: LinuC3PS、Docker
要約: コンテナとホストの間で、ファイルやディレクトリをコピーするコマンドです。
実行中のコンテナでも、止まっているコンテナでも使えます。コンテナ側は、`コンテナ名:パス` の形で書きます。
例: `docker cp web:/etc/nginx/nginx.conf ./nginx.conf`、`docker cp ./index.html web:/usr/share/nginx/html/`
注意: コンテナを作り直すと、コピーしたファイルは消えます。続けて使うなら、ボリュームを使います。
関連: ボリューム、バインドマウント

### HEALTHCHECK
試験: LinuC3PS、Docker
要約: Dockerfile で、コンテナが正常に動いているかを調べるコマンドを決める命令です。
指定した間隔でコマンドを実行します。結果で、コンテナの状態が `healthy`、`unhealthy`、`starting` に変わります。
例: `HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD curl -f http://localhost/ || exit 1`
注意: Docker 単体では、`unhealthy` になってもコンテナを自動で再起動しません。再起動は、Swarm や別の仕組みが行います。
関連: ヘルスチェック、Dockerfile、再起動ポリシー

### docker login
試験: LinuC3PS、Docker
要約: コンテナレジストリにログインするコマンドです。
ログインの情報は、`~/.docker/config.json` に保存されます。認証の情報を外部の保管庫(credential helper)に任せる設定もできます。
例: `docker login registry.example.com`、`cat ~/.docker/config.json`
注意: 既定では、パスワードがエンコードされただけで保存されます。ファイルの権限を絞り、できれば credential helper を使います。
関連: レジストリ、Docker

### env_file
試験: LinuC3PS、Docker
要約: Docker Compose で、環境変数を、別のファイルから読み込む設定です。
`KEY=値` の形で書いたファイルを、サービスに渡します。設定を、Compose のファイルから分けられます。
例: `env_file: .env.web`
注意: ファイルに秘密の値を書くなら、Git に入れないようにします。
関連: Docker Compose、環境変数

### 特権コンテナ
別名: --privileged
試験: LinuC3SS、Docker
要約: ホストのほぼすべての権限を与えて動かす、コンテナです。
`--privileged` を付けると、すべてのケーパビリティと、ホストのデバイスへのアクセスが与えられ、seccomp などの制限も外れます。コンテナの隔離が、ほとんど働きません。
例: `docker run --privileged ...`
注意: 通常は使いません。必要な権限だけを、`--cap-add` や `--device` で与えます。
関連: ケーパビリティ、seccomp、Docker

### 読み取り専用ルートファイルシステム
別名: --read-only
試験: LinuC3SS、Docker、K8s
要約: コンテナのルートファイルシステムを、読み取り専用にする設定です。
攻撃者がコンテナに入っても、ファイルを書き換えにくくなります。書き込みが必要な場所だけ、`tmpfs` やボリュームを付けます。
例: `docker run --read-only --tmpfs /tmp nginx`
注意: アプリケーションが、書き込めない場所に書こうとして、起動に失敗することがあります。書き込みの必要な場所を、先に調べます。
関連: tmpfs、ボリューム、securityContext

### docker run
試験: Docker、LinuC102v11
要約: イメージからコンテナを作って起動するコマンドです。
イメージがなければ、先に取得します。オプションで、名前、ポート、ボリューム、環境変数などを決めます。`docker create` は作るだけで、起動しません。
例: `docker run -d --name web -p 8080:80 nginx`
注意: 後ろに書いた引数は、イメージの CMD を置き換えます。
関連: docker run のオプション、docker ps、ENTRYPOINT

### docker run のオプション
別名: -it、--rm、--env-file、--entrypoint
試験: Docker、LinuC102v11
要約: `docker run` で、コンテナの動き方を決める主なオプションです。
`-it` は対話操作のために端末をつなぎます。`--rm` は終了したときにコンテナを自動で消します。`--env-file` はファイルから環境変数を渡し、`--entrypoint` はイメージの ENTRYPOINT を置き換えます。
例: `docker run --rm -it ubuntu bash`
注意: `-it` は、`-i`(入力を開いたままにする)と `-t`(端末を割り当てる)を合わせたものです。
関連: docker run、ENTRYPOINT

### docker pull
試験: Docker
要約: レジストリからイメージを取得するコマンドです。
`docker push` は逆に、手元のイメージをレジストリへ送ります。タグを省くと `latest` を取得します。
例: `docker pull nginx:1.27`
注意: push するには、送り先(Docker Hub ならユーザー名、ほかのレジストリならレジストリ名)を含む名前を、イメージに付けておきます。
関連: レジストリ、タグ、docker login

### docker ps
別名: docker container ls
試験: Docker、LinuC102v11
要約: 動いているコンテナの一覧を表示するコマンドです。
`-a` を付けると、止まったコンテナも出ます。名前、状態、公開ポートなどが分かります。
例: `docker ps -a`
注意: 終了したコンテナは `-a` を付けないと出ません。
関連: docker run、docker logs

### docker images
別名: docker image ls
試験: Docker
要約: 手元にあるイメージの一覧を表示するコマンドです。
名前、タグ、イメージ ID、大きさが出ます。不要なイメージは `docker rmi` で消します。
例: `docker images`
注意: コンテナの削除は `docker rm`、イメージの削除は `docker rmi` です。
関連: イメージ、docker rm

### docker rm
試験: Docker
要約: コンテナを削除するコマンドです。
イメージの削除は `docker rmi` です。動いているコンテナは、`-f` を付けるか、先に止める必要があります。コンテナが使っているイメージは、そのままでは消せません。
例: `docker rm web`、`docker rmi nginx:1.27`
注意: 名前が似ていますが、`rm` はコンテナ、`rmi` はイメージです。
関連: docker ps、docker images

### docker top
試験: Docker
要約: コンテナの中で動いているプロセスの一覧を、ホストから見るコマンドです。
コンテナに入らずに、動いているプロセスを確かめられます。
例: `docker top web`
注意: コンテナの中でプロセスを調べたいなら、`docker exec` を使います。
関連: docker exec、docker stats

### docker diff
試験: Docker
要約: コンテナが、元のイメージから変えたファイルの一覧を表示するコマンドです。
追加(A)、変更(C)、削除(D)のしるしが付きます。書き込み層の中身を確かめるのに使います。
例: `docker diff web`
注意: ボリュームやバインドマウントの変更は出ません。
関連: 書き込み層

### docker events
試験: Docker
要約: Docker デーモンで起きたできごとを、流れで表示するコマンドです。
コンテナの起動、停止、強制終了、イメージの取得などが出ます。障害の時刻をたどるときに使います。
例: `docker events --since 1h`
注意: 過去の全履歴を持つものではなく、指定した期間のものだけが出ます。
関連: Docker デーモン

### Dockerfile の命令
別名: FROM、RUN、COPY、ADD、WORKDIR、LABEL
試験: Docker、SC
要約: イメージの作り方を書く、Dockerfile の主な命令です。
`FROM` はもとになるイメージ、`RUN` はビルド中に実行するコマンド、`COPY` と `ADD` はファイルの取り込みです。`WORKDIR` は作業するディレクトリ、`LABEL` はイメージに付ける情報を決めます。
例: `FROM node:22`、`RUN npm ci`、`COPY . /app`
注意: `ADD` は URL や圧縮ファイルの展開もできるので、ふつうは動きの分かりやすい `COPY` を使います。
関連: Dockerfile、レイヤー

### ENV と ARG
別名: ENV、ARG、--build-arg
試験: Docker
要約: Dockerfile で変数を決める 2 つの命令です。
`ENV` で決めた値は、できたイメージとコンテナの環境変数として残ります。`ARG` はビルド中だけ使い、`--build-arg` で値を渡します。
例: `ARG VERSION=1.0` と `docker build --build-arg VERSION=2.0 .`
注意: パスワードを ENV や ARG に書くと、イメージの履歴から読めてしまいます。
関連: Dockerfile、docker build

### exec 形式と shell 形式
別名: exec form、shell form
試験: Docker
要約: RUN、CMD、ENTRYPOINT の、コマンドの 2 通りの書き方です。
exec 形式は `["a", "b"]` のように配列で書き、シェルを通さず直接実行します。shell 形式は文字列で書き、`/bin/sh -c` を通して実行します。
例: `CMD ["nginx", "-g", "daemon off;"]`(exec 形式)
注意: shell 形式ではシェルが PID 1 になり、`docker stop` の SIGTERM がアプリに届かないことがあります。
関連: ENTRYPOINT、PID 1

### tini
別名: --init、docker-init
試験: Docker
要約: コンテナの PID 1 として動く、小さな初期化プロセスです。
シグナルを子プロセスに転送し、終わった子プロセス(ゾンビ)を回収します。`docker run --init` で有効になります。
例: `docker run --init myapp`
注意: アプリが PID 1 の役目を持たないと、シグナルが効かずゾンビが残ります。
関連: PID 1、docker stop

### 終了コード 137
別名: Exited (137)
試験: Docker、K8s
要約: コンテナが SIGKILL で強制終了されたことを示す終了コードです。
137 は 128 に 9(SIGKILL の番号)を足した値です。メモリの上限を超えた OOM や、`docker stop` の猶予が切れたときに出ます。
例: `docker inspect --format '{{.State.OOMKilled}}' web` が `true` なら、メモリ不足です。
注意: 137 だけでは原因が決まりません。OOMKilled の値も確かめます。
関連: OOMKilled、docker stop

### コンテナのリソース制限
別名: --memory、--cpus、--pids-limit、--memory-swap
試験: Docker
要約: コンテナが使うメモリ、CPU、プロセス数の上限を決める設定です。
`--memory` を超えると OOM で強制終了されます。`--cpus` は CPU の使用量を抑え、`--pids-limit` はプロセス数を抑えます。`--memory-swap` はメモリとスワップを合わせた上限です。
例: `docker run --memory 512m --cpus 1.5 myapp`
注意: メモリの上限は強制終了につながり、CPU の上限は遅くなるだけです。
関連: cgroups、OOMKilled

### ゾンビプロセス
別名: defunct
試験: Docker
要約: 終了したのに、親が終了状態を回収していないプロセスです。
プロセス表に残り続けます。コンテナの PID 1 が子プロセスを回収しないと、たまります。
例: `ps` の表示で状態が `Z` になっているプロセスです。
注意: すでに終了しているので、`kill` では消せません。回収する親を直すか、親を終了させます。
関連: tini、PID 1

### host ネットワーク
別名: --network host
試験: Docker
要約: コンテナが、ホストのネットワークをそのまま使う方式です。
ネットワークの分離がなくなり、ポートの公開(`-p`)は不要です。ホストのポートと衝突することがあります。
例: `docker run --network host nginx`
注意: ネットワークの分離がなくなるので、安全性は下がります。
関連: bridge ネットワーク、ポートの公開

### none ネットワーク
別名: --network none
試験: Docker
要約: コンテナに、外部へのネットワークをつながない方式です。
ループバックだけがあり、外とは通信できません。ネットワークが要らない処理や、通信を禁じたい処理に使います。
例: `docker run --network none busybox`
注意: ポートを公開しても、外からはつながりません。
関連: bridge ネットワーク

### overlay ネットワーク
試験: Docker
要約: 複数のホストにまたがって、コンテナ同士をつなぐネットワークです。
Docker Swarm などで、別々のホストのコンテナが同じネットワークにいるように通信できます。単一のホストの学習では、bridge を使います。
例: `docker network create -d overlay mynet`
注意: 同じホストの中だけなら、bridge で足ります。
関連: bridge ネットワーク、macvlan

### docker network
別名: docker network create、docker network ls、docker network connect、docker network inspect
試験: Docker
要約: Docker のネットワークを作ったり、調べたり、つなぎ替えたりするコマンドです。
`create` で作り、`ls` で一覧、`inspect` で中身を見ます。`connect` で、動いているコンテナを別のネットワークにもつなげます。
例: `docker network create app-net`
注意: 既定の bridge では、コンテナ名で名前解決できません。ユーザー定義ネットワークを作って使います。
関連: bridge ネットワーク、コンテナ名による名前解決

### コンテナ名による名前解決
別名: Docker の組み込み DNS
試験: Docker
要約: ユーザー定義ネットワークで、コンテナ名が IP アドレスに変わる仕組みです。
Docker が持つ DNS サーバーが、コンテナの中から `127.0.0.11` で見えます。同じネットワークのコンテナ同士は、名前で接続できます。
例: web から `db:5432` に接続します。
注意: 既定の bridge ネットワークでは動きません。
関連: bridge ネットワーク、docker network

### ネットワーク名前空間の共有
別名: --network container:
試験: Docker
要約: 別のコンテナと、同じネットワーク名前空間に入る指定です。
IP アドレスやポートを共有します。調査用のコンテナを、問題のコンテナと同じネットワークの中で動かすときに使います。
例: `docker run -it --network container:web nicolaka/netshoot`
注意: 共有したコンテナの間では、ポートが衝突します。
関連: namespace、netshoot

### netshoot
別名: nicolaka/netshoot
試験: Docker、K8s
要約: ネットワークの調査道具を詰め込んだ、コンテナイメージです。
`dig`、`curl`、`tcpdump` などが入っています。調べたいコンテナや Pod のネットワークに入って、通信を確かめるときに使います。
例: `docker run -it --network container:web nicolaka/netshoot`
注意: 本番に常駐させず、調査のときだけ動かします。
関連: ネットワーク名前空間の共有、エフェメラルコンテナ

### --link
別名: レガシーリンク
試験: Docker
要約: コンテナ同士をつなぐ、古い方法です。
別のコンテナの名前を、自分から見える名前にします。今は、ユーザー定義ネットワークの名前解決が代わりです。
例: `docker run --link db:db web`
注意: 古い方法なので、新しく使いません。
関連: コンテナ名による名前解決

### host.docker.internal
別名: host-gateway
試験: Docker
要約: コンテナの中から、ホストを指す名前です。
Docker Desktop では、この名前が使えます。Linux では `--add-host=host.docker.internal:host-gateway` を付けると使えます。
例: コンテナから、ホストで動く DB に `host.docker.internal:5432` で接続します。
注意: `localhost` は、コンテナ自身を指します。ホストではありません。
関連: bridge ネットワーク、Docker Desktop

### -v と --mount
別名: --mount、--volume
試験: Docker
要約: コンテナにボリュームやディレクトリを取り付ける、2 つの書き方です。
`-v` は `元:先:オプション` を 1 つの文字列で書きます。`--mount` は `type=`、`source=`、`target=` のように名前を付けて書きます。
例: `-v data:/var/lib/mysql`、`--mount type=volume,source=data,target=/var/lib/mysql`
注意: `-v` で存在しないホストのパスを指すと、ディレクトリが作られます。`--mount` ではエラーになります。
関連: ボリューム、バインドマウント

### --volumes-from
試験: Docker
要約: 別のコンテナのボリュームを、そのまま取り付けるオプションです。
データの退避(バックアップ)用のコンテナを作るときに使います。
例: `docker run --rm --volumes-from db -v $(pwd):/backup busybox tar cf /backup/db.tar /var/lib/mysql`
注意: 取り付けたボリュームは、元のコンテナと同じ場所に見えます。
関連: ボリューム

### dangling イメージ
別名: dangling
試験: Docker
要約: 名前もタグもなくなって、どこからも参照されていないイメージです。
`<none>` と表示されます。同じタグで作り直すと、古いイメージがこうなります。
例: `docker image prune` で消せます。
注意: `-a` を付けると、使っていないイメージも消えます。
関連: docker image prune、イメージ

### docker system df
試験: Docker
要約: Docker が使っているディスクの量を、種類ごとに表示するコマンドです。
イメージ、コンテナ、ボリューム、ビルドキャッシュの大きさと、消せる量が分かります。
例: `docker system df`
注意: 容量不足のときに、まず何が大きいかを確かめます。
関連: docker system prune、docker image prune

### /var/lib/docker
別名: data-root
試験: Docker
要約: Docker が、イメージやボリュームなどを置く、既定のディレクトリです。
場所は `daemon.json` の `data-root` で変えられます。容量の大きいディスクに移すときに使います。
例: `docker system df` の使用量が、このディレクトリの大きさに近くなります。
注意: 移すときは、Docker を止めてから、中身をコピーします。
関連: daemon.json、docker system df

### docker context
別名: docker context create、docker context use、DOCKER_CONTEXT
試験: Docker
要約: どの Docker デーモンにつなぐかを、名前で切り替える仕組みです。
別のホストの Docker に、`ssh://` で接続できます。`--context` や `DOCKER_CONTEXT` で、コマンドごとにも切り替えられます。
例: `docker context create remote --docker "host=ssh://user@host"`
注意: 環境変数 `DOCKER_HOST` を設定すると、context より優先されます。
関連: Docker デーモン

### Compose のプロジェクト名
別名: COMPOSE_PROJECT_NAME
試験: Docker
要約: Compose が、コンテナやネットワークの名前の頭に付ける名前です。
既定ではディレクトリの名前です。`-p` か環境変数で変えられます。既定のネットワークは `<プロジェクト名>_default` になります。
例: `docker compose -p demo up -d`
注意: プロジェクト名が違うと、同じ compose.yaml でも別のものとして扱われます。
関連: Docker Compose

### Compose の depends_on
別名: service_started、service_healthy、service_completed_successfully
試験: Docker
要約: Compose で、サービスの起動の順番と待つ条件を決める設定です。
`service_started` は起動しただけ、`service_healthy` はヘルスチェックが通るまで、`service_completed_successfully` は正常に終了するまで待ちます。
例: `depends_on: { db: { condition: service_healthy } }`
注意: 条件を書かないと、起動を待つだけで、準備ができるまでは待ちません。
関連: HEALTHCHECK、Docker Compose

### docker compose の主なコマンド
別名: docker compose up、docker compose down、docker compose run、docker compose config
試験: Docker
要約: Compose でサービスを起動、停止、確認するコマンドです。
`up -d` は作って起動し、`down` は止めて消します。`down -v` はボリュームも消します。`config` は展開後の設定を表示します。
例: `docker compose up -d --build`
注意: `down -v` でデータのボリュームが消えます。
関連: Docker Compose、docker exec

### .env ファイル
試験: Docker
要約: Compose で、変数の値を書いておくファイルです。
compose.yaml の中の `${VAR}` に、値を入れます。`${VAR:-既定値}` は未設定のときの値、`${VAR:?メッセージ}` は未設定ならエラーにします。サービスの `env_file` は、コンテナの環境変数にする別の仕組みです。
例: `${TAG:-latest}`
注意: `.env` は compose.yaml の中の展開用で、`env_file` はコンテナの中に渡します。
関連: Docker Compose

### compose.override.yaml
試験: Docker
要約: compose.yaml に重ねて、設定を上書きするファイルです。
開発用の設定を分けるときに使います。`-f` を並べて、複数のファイルを重ねることもできます。
例: `docker compose -f compose.yaml -f compose.prod.yaml up -d`
注意: ファイルの名前が既定のものなら、自動で読み込まれます。
関連: Docker Compose

### Compose の profiles
試験: Docker
要約: 特定のサービスを、必要なときだけ起動するための印です。
サービスに `profiles` を付けると、指定しない限り起動しません。デバッグ用のサービスなどに使います。
例: `docker compose --profile debug up`
注意: profiles を付けたサービスは、指定しなければ起動しません。
関連: Docker Compose

### docker compose watch
別名: up --watch
試験: Docker
要約: ファイルの変更を見て、自動で反映する Compose の機能です。
`sync` はファイルをコンテナに同期し、`rebuild` はイメージを作り直します。`sync+restart` は同期してから再起動します。開発のときに使います。
例: `docker compose watch`
注意: 依存関係のファイル(`package.json` など)を変えたときは、`rebuild` の動きにします。
関連: Docker Compose

### Compose の secrets
別名: /run/secrets
試験: Docker
要約: パスワードなどを、環境変数を使わずにコンテナへ渡す仕組みです。
値はコンテナの `/run/secrets/` の下にファイルとして置かれます。元はファイルか環境変数で決めます。
例: `secrets: { db_password: { file: ./db_password.txt } }`
注意: 環境変数に書くより、`inspect` などで見えにくくなります。
関連: _FILE 形式、Docker Compose

### _FILE 形式
別名: _FILE
試験: Docker
要約: 値そのものでなく、値を入れたファイルのパスを渡す、環境変数の書き方です。
公式イメージの多くが対応しています。Compose の secrets と組み合わせて使います。
例: `POSTGRES_PASSWORD_FILE=/run/secrets/db_password`
注意: すべてのイメージが対応しているわけではありません。
関連: Compose の secrets

### Compose の資源制限
別名: mem_limit、reservations
試験: Docker
要約: Compose で、サービスが使うメモリや CPU を決める設定です。
`mem_limit` と `cpus` は上限です。`reservations` は、確保しておく量を決めます。
例: `deploy: { resources: { limits: { memory: 512m } } }`
注意: 上限を超えるメモリを使うと、強制終了されます。
関連: コンテナのリソース制限、Docker Compose

## イメージの配布と信頼

### レジストリ
別名: コンテナレジストリ
試験: Docker、K8s、SC
要約: コンテナのイメージを保存して配る場所です。
イメージを保存して配るサーバーです。Docker Hub、Amazon ECR、GitHub Container Registry などがあります。同じ名前のイメージの集まりをリポジトリと呼びます。
例: Docker Hub、Amazon ECR、GitHub Container Registry
注意: 非公開のレジストリから pull するには、`docker login` や `imagePullSecrets` で認証します。
関連: イメージ、タグ、ECR

### タグ
別名: イメージタグ
試験: Docker、K8s、SC
要約: イメージの版を表す名前です。
イメージの名前の `:` の後ろの部分です(`nginx:1.27` の `1.27`)。付け替えられるので、同じタグでも中身が変わることがあります。`latest` は最新の保証がない、省略したときの名前です。
例: `nginx:1.27`、`app:2026-11-19`、`app:latest`
注意: タグは後から別のイメージに付け替えられるので、本番では版を固定するかダイジェストを使います。
関連: ダイジェスト(イメージ)、イメージ

### ダイジェスト(イメージ)
別名: イメージダイジェスト
試験: Docker、K8s
要約: イメージの中身から計算したハッシュで、中身が同じなら同じ値です。
イメージの中身から計算したハッシュ値(`@sha256:…`)です。中身が変われば必ず変わるので、まったく同じイメージを指定できます。
例: `nginx@sha256:…`、`docker images --digests`
注意: ダイジェストで指定すれば、必ず同じ中身のイメージが使われます。
関連: タグ、ハッシュ

### イメージの署名
別名: Cosign、Sigstore、Notation
試験: Docker、K8s
要約: イメージを作った人と、改ざんのないことを示す署名です。
イメージに電子署名を付け、デプロイの前に、信頼できる人が作った改ざんのないイメージかを確かめることです。今は Sigstore(Cosign)や Notation を使います。
例: `cosign sign`、`cosign verify`、Notation
注意: Docker Content Trust は廃止されました。今は Cosign や Notation を使います。
関連: 電子署名、イメージ

### SBOM
別名: ソフトウェア部品表
試験: Docker、SC
要約: ソフトウェアに含まれる部品の一覧です。
ソフトウェアに含まれる部品(ライブラリとバージョン)の一覧です。新しい脆弱性が見つかったときに、影響を受けるものをすぐに探せます。
例: `docker buildx build --sbom=true`、`syft app:1.0`
注意: 新しい脆弱性が見つかったときに、影響を受けるイメージをすぐに探せます。
関連: 脆弱性スキャン

### Alpine Linux
試験: Docker
要約: 小さく作られた Linux のディストリビューションです。
イメージが小さいため、コンテナのもとによく使われます。標準の C ライブラリに、glibc でなく musl を使います。
例: `FROM alpine:3.20`
注意: glibc を前提にしたバイナリは、動かないことがあります。
関連: slim イメージ、scratch

### slim イメージ
別名: -slim
試験: Docker
要約: 標準のイメージから、不要なものを減らした版です。
名前に `-slim` が付きます。Debian がもとで、glibc のまま小さくできます。
例: `FROM python:3.12-slim`
注意: 必要な道具が入っていないことがあるので、足りないものは自分で入れます。
関連: Alpine Linux、イメージ

### scratch
試験: Docker
要約: 中身が空の、特別なもとのイメージです。
静的にリンクした実行ファイルだけを置いて、とても小さなイメージを作れます。シェルも入っていません。
例: `FROM scratch` の後に `COPY app /app` と書きます。
注意: シェルがないので、`docker exec` でシェルには入れません。
関連: distroless、マルチステージビルド

### BuildKit
読み: ビルドキット
試験: Docker
要約: Docker の新しいイメージのビルドエンジンです。
並列に作り、キャッシュを細かく使えます。`docker buildx` は、BuildKit を使うためのコマンドです。`RUN --mount=type=cache` でキャッシュを残せ、`--mount=type=secret` で秘密の値をイメージに残さず渡せます。
例: `docker buildx build -t app .`
注意: 最近の Docker では、既定で使われます。
関連: ビルドキャッシュ、マルチステージビルド

### docker build
試験: Docker
要約: Dockerfile からイメージを作るコマンドです。
`-t` で名前とタグを付け、`-f` で Dockerfile を指定します。`--build-arg` で値を渡し、`--platform` で CPU の種類を決めます。最後の引数は、ビルドコンテキストです。
例: `docker build -t myapp:1.0 .`
注意: 末尾の `.` を忘れると、ビルドコンテキストがなくてエラーになります。
関連: Dockerfile、ビルドコンテキスト

### docker tag
試験: Docker
要約: 既存のイメージに、別の名前やタグを付けるコマンドです。
中身は複製されず、同じイメージに名前が増えます。レジストリへ push する前に、レジストリ名を付けるのに使います。
例: `docker tag myapp:1.0 registry.example.com/myapp:1.0`
注意: イメージの複製ではなく、名前を足すだけです。
関連: タグ、docker pull

### latest タグ
別名: latest
試験: Docker
要約: タグを省いたときに使われる、既定のタグです。
最新という意味ではありません。上書きされるので、本番では版を固定したタグを使います。
例: `nginx` と書くと、`nginx:latest` になります。
注意: `latest` は、最後に push したものを指すだけで、いつ変わるか分かりません。
関連: タグ、ダイジェスト(イメージ)

### Docker Hub
読み: ドッカーハブ
試験: Docker
要約: Docker が運営する、既定のコンテナレジストリです。
レジストリ名を省くと、ここから取得します。匿名で取得できる回数には制限があります【要確認】。公式イメージは、`docker.io/library/` の下にあります。
例: `docker pull nginx` は、`docker.io/library/nginx:latest` になります。
注意: 取得の回数を超えると、pull が拒否されます。
関連: レジストリ、レジストリミラー

### GHCR
別名: GitHub Container Registry
試験: Docker
要約: GitHub が提供する、コンテナのレジストリです。
`ghcr.io` を使います。GitHub のアカウントやトークンで認証できます。
例: `docker pull ghcr.io/owner/app:1.0`
注意: push には、パッケージの書き込みの権限を持つトークンが要ります。
関連: レジストリ、docker login

### Artifact Registry
試験: Docker
要約: Google Cloud が提供する、コンテナイメージなどのレジストリです。
Google Cloud の権限の仕組み(IAM)と連携して使います。Azure では、Azure Container Registry(ACR)が同じ役割です。
例: `asia-northeast1-docker.pkg.dev/プロジェクト/リポジトリ/app:1.0`
注意: 古い Google Container Registry(GCR)は、Artifact Registry に置き換えられています【要確認】。
関連: ECR、レジストリ

### プライベートレジストリ
別名: registry:2
試験: Docker、Terraform
要約: 自分で運用する、社内などのコンテナレジストリです。
公式の `registry:2` イメージで、手軽に作れます。認証や暗号化(TLS)は、別に設定します。
例: `docker run -d -p 5000:5000 registry:2`
注意: 認証も TLS もない状態を、外に公開しません。
関連: レジストリ、docker pull

### レジストリミラー
別名: プルスルーキャッシュ
試験: Docker
要約: 外のレジストリの内容を、手前で保存して配るレジストリです。
取得の回数制限を避けたり、取得を速くしたりできます。デーモンの設定で、ミラーを指定します。
例: `daemon.json` の `registry-mirrors` にミラーの URL を書きます(Docker Hub からの取得にだけ使われます)。
注意: ミラーが落ちると取得できなくなるので、元のレジストリへの切り替えも考えます。
関連: Docker Hub、daemon.json

### セマンティックバージョニング
別名: セマンティックバージョン、semver
試験: Docker、Terraform
要約: 版を、主、副、修正の 3 つの数で表す決め方です。
`1.4.2` のように書きます。互換性のない変更は主を、機能の追加は副を、修正は最後の数を上げます。
例: `myapp:1.4.2`
注意: タグには、`latest` でなく版を付けて、どの版かを分かるようにします。
関連: タグ、latest タグ

### マルチアーキテクチャイメージ
別名: manifest list
試験: Docker
要約: 1 つのタグで、複数の CPU の種類に対応するイメージです。
`manifest list` が、CPU ごとのイメージを指します。取得するときに、自分の CPU に合うものが選ばれます。`docker buildx build --platform` で作れます。
例: `docker buildx build --platform linux/amd64,linux/arm64 -t app:1.0 --push .`
注意: CPU が違うイメージは、そのままでは動きません。
関連: BuildKit、タグ

### provenance
別名: 来歴
試験: Docker、SC
要約: イメージを、どこで、どうビルドしたかを記録した情報です。
イメージに付ける証明(attestation)の 1 つです。SBOM と合わせて、供給元の確かさを確かめるのに使います。
例: `docker buildx build --provenance=true --sbom=true`
注意: 署名とは別のもので、来歴は作った経緯の記録です。
関連: SBOM、イメージの署名

### docker.sock
別名: /var/run/docker.sock
試験: Docker
要約: Docker デーモンが待ち受ける、UNIX ソケットのファイルです。
これをコンテナにマウントすると、そのコンテナが、ホストの Docker を操作できます。事実上、ホストの root と同じ権限になります。
例: `-v /var/run/docker.sock:/var/run/docker.sock`
注意: 信頼できないコンテナに、マウントしません。
関連: Docker デーモン、docker グループ

### docker グループ
試験: Docker
要約: Docker を sudo なしで使えるようにする、Linux のグループです。
このグループに入ると、デーモンを操作できます。結果として、root と同じ権限を持つことになります。
例: `usermod -aG docker ユーザー`
注意: 信頼できる人だけを入れます。
関連: docker.sock、Docker デーモン

### Linux ケーパビリティ制限
別名: --cap-drop、--cap-add
試験: Docker
要約: コンテナの権限を、細かく減らしたり足したりする指定です。
`--cap-drop ALL` で全部を外し、必要なものだけを `--cap-add` で足します。
例: `docker run --cap-drop ALL --cap-add NET_BIND_SERVICE nginx`
注意: 外せる権限は外し、足すのは必要なものだけにします。
関連: ケーパビリティ

### ビルドシークレット
別名: --mount=type=secret
試験: Docker
要約: ビルド中だけ秘密の値を使い、イメージに残さない仕組みです。
BuildKit の機能です。`RUN --mount=type=secret` で、ビルド中だけファイルとして見えます。
例: `docker build --secret id=token,src=token.txt .`
注意: `ARG` や `ENV` で渡した値は、イメージに残ります。
関連: BuildKit、ENV と ARG

## Kubernetes の構成

### Kubernetes
別名: K8s
読み: クバネティス、クーバネティス、クーベルネティス、クーベネティス、クバネテス
試験: K8s、SC
要約: 多くのコンテナを、宣言した状態に保ちながら動かす仕組みです(オーケストレーション)。
多数のコンテナを、複数のサーバー(ノード)の上で自動で配置し、増やし、直す、コンテナのオーケストレーションの仕組みです。あるべき状態を宣言すると、今の状態をそれに近づけ続けます。
例: `kubectl apply -f deploy.yaml`
注意: 「あるべき状態」を書き、コントローラーが差を埋め続ける、という考え方が基本です。
関連: クラスタ、Pod、宣言的

### クラスタ
別名: Kubernetes クラスタ
試験: K8s、SC
要約: コントロールプレーンとワーカーノードを合わせた、Kubernetes の全体です。
Kubernetes の、コントロールプレーンと、アプリを動かすワーカーノードの集まりです。
例: `kubectl cluster-info`、`kubectl get nodes`
注意: 本番では、コントロールプレーンを 3 台以上の奇数にして冗長化します。
関連: コントロールプレーン、ワーカーノード

### コントロールプレーン
試験: K8s
要約: クラスタ全体を管理する部品の集まりです。
クラスタの頭脳にあたる部品の集まりです。API サーバー、etcd、スケジューラー、コントローラーマネージャーがあります。
例: kube-apiserver、etcd、kube-scheduler、kube-controller-manager
注意: kubeadm のクラスタでは、これらは `/etc/kubernetes/manifests/` の静的 Pod として動きます。
関連: kube-apiserver、etcd、kube-scheduler

### ワーカーノード
別名: ノード(Kubernetes)
試験: K8s
要約: アプリの Pod が実際に動くマシンです。
Pod を実際に動かすサーバーです。kubelet、kube-proxy、コンテナランタイムが動いています。
例: kubelet、kube-proxy、コンテナランタイム
注意: ノードが NotReady になったら、まず kubelet とコンテナランタイムを確かめます。
関連: kubelet、kube-proxy

### kube-apiserver
別名: API サーバー
試験: K8s、SC
要約: Kubernetes のすべての操作を受け付ける窓口です。
Kubernetes のすべての操作の入口です。認証と認可をしてから、etcd に読み書きします。kubectl も、ほかの部品も、すべてここを通します。
例: 6443 番、`kubectl` の接続先
注意: ほかの部品同士も直接は話さず、すべて API サーバーを通します。
関連: etcd、kubectl

### etcd
読み: エトセディー、エトシーディー
試験: K8s
要約: クラスタのすべての状態を保存するデータベースです。
Kubernetes のクラスタのすべての状態を保存する、キーバリューストア(キーと値の組でデータを保存するデータベース)です。失うとクラスタの定義を失うので、スナップショットでバックアップします。台数は奇数にします。
例: `etcdctl snapshot save`、`etcdutl snapshot restore`
注意: 過半数が動いていないと書き込めないので、台数は 3 や 5 の奇数にします。
関連: kube-apiserver、バックアップ

### kube-scheduler
別名: スケジューラー
試験: K8s
要約: 新しい Pod をどのノードに置くかを決める部品です。
まだノードが決まっていない Pod に、資源の空き(requests)や条件(taint、affinity)を見て、置くノードを決める部品です。
例: requests、taint、affinity を見て選ぶ
注意: 止まると新しい Pod が Pending のままになり、イベントも付きません。
関連: requests、taint

### kube-controller-manager
別名: コントローラーマネージャー
試験: K8s
要約: Deployment などの組み込みのコントローラーをまとめて動かす部品です。
Deployment、ReplicaSet、Node などのコントローラーをまとめて動かす部品です。コントローラーは、あるべき状態と今の状態を比べ、差をなくす動きを繰り返します(調整ループ)。
例: Deployment → ReplicaSet → Pod を作る
注意: 止まると、Deployment を作っても ReplicaSet や Pod が作られません。
関連: コントロールプレーン、Deployment

### コントローラー
別名: 調整ループ、reconcile
試験: K8s
要約: あるべき状態と今の状態を見比べ、差を埋め続けるプログラムです。
リソースのあるべき状態(spec)と今の状態(status)を見比べ、差を埋める操作を繰り返すプログラムです。Deployment や Job の動きも、それぞれのコントローラーが担います。
例: Deployment のコントローラー、Ingress コントローラー、オペレーター
注意: 手で Pod を消しても作り直されるのは、コントローラーが差を埋めるからです。
関連: kube-controller-manager、オペレーター

### Admission コントローラー
別名: アドミッションコントローラー、admission webhook
試験: K8s
要約: API サーバーが保存する前に、リクエストを確かめたり書き換えたりする仕組みです。
API サーバーが、認証と認可の後、etcd に保存する前に、リクエストを確かめたり書き換えたりする仕組みです。Pod Security Admission や ResourceQuota の確認もこの段階で動きます。
例: Pod Security Admission、ResourceQuota、ValidatingAdmissionPolicy、webhook
注意: 認証と認可の後に動きます。拒否されたら作成のときにエラーになります。
関連: kube-apiserver、Pod Security Admission

### kubelet
読み: キューブレット
試験: K8s
要約: 各ノードで動き、Pod のコンテナを起動して状態を報告する部品です。
各ノードで動き、割り当てられた Pod をコンテナランタイムで起動し、状態を API サーバーに報告するエージェントです。systemd のサービスとして動きます。
例: `systemctl status kubelet`、`journalctl -u kubelet`
注意: kubelet は Pod ではなく systemd のサービスなので、kubectl ではログを見られません。
関連: ワーカーノード、静的 Pod、CRI

### kube-proxy
試験: K8s
要約: 各ノードで、Service への通信を Pod に振り分ける規則を作る部品です。
各ノードで、Service の仮想 IP への通信を Pod に振り分けるルール(iptables など)を作る部品です。
例: iptables、IPVS、nftables のモード
注意: Cilium のように、kube-proxy の代わりをする CNI もあります。
関連: Service、iptables

### CRI
別名: CNI、CSI
試験: K8s、SC
要約: kubelet とコンテナランタイムをつなぐ標準のインターフェースです。
Kubernetes と外の部品をつなぐ標準のインターフェースです。CRI はコンテナランタイム、CNI はネットワーク(Pod の IP と通信)、CSI はストレージをつなぎます。
例: CRI: containerd / CNI: Calico / CSI: EBS CSI ドライバー
注意: 名前の真ん中の語(Runtime、Network、Storage)で覚えます。
関連: containerd、CNI プラグイン

### CNI プラグイン
試験: K8s
要約: Pod に IP アドレスを付け、Pod 同士の通信を作る部品です。
Pod に IP アドレスを付け、ノードをまたいだ Pod の通信を作る部品です。Calico、Cilium、Flannel などがあります。入れるまでノードは NotReady のままです。NetworkPolicy に対応しないものもあります。
例: Calico、Cilium、Flannel、AWS VPC CNI
注意: 入れるまでノードは NotReady で、CoreDNS は Pending のままです。
関連: CRI、NetworkPolicy

### 静的 Pod
試験: K8s
要約: API サーバーではなく、kubelet がファイルから直接起動する Pod です。
API サーバーを通さず、kubelet がノードの `/etc/kubernetes/manifests/` の YAML を直接読んで動かす Pod です。kubeadm のクラスタのコントロールプレーンの部品はこれで動いています。kubectl で見えるものはミラー Pod と呼ばれる写しで、消しても作り直されます。
例: `/etc/kubernetes/manifests/kube-apiserver.yaml`
注意: kubectl で消しても kubelet がすぐに作り直します。止めるにはファイルを移します。
関連: kubelet、kubeadm

### cloud-controller-manager
試験: K8s
要約: クラウド事業者との連携を担う、コントロールプレーンの部品です。
ロードバランサーや、ノードの情報など、クラウドの機能を Kubernetes から使うための処理をまとめています。
例: Service の type を LoadBalancer にすると、クラウドのロードバランサーを作ります。
注意: クラウドの外のクラスタには、ないことがあります。
関連: コントロールプレーン、kube-controller-manager

### バージョンスキュー
試験: K8s
要約: クラスタの部品どうしで、許される版の差です。
アップグレードは、マイナーバージョンを 1 つずつ上げます。kubelet は API サーバーより新しくできません。
例: 1.30 から 1.32 に、いきなり上げません。
注意: 許される差は、公式の対応表で確かめます。
関連: kubeadm、kubelet

### etcd のバックアップ
別名: etcdctl snapshot save、etcdctl snapshot restore
試験: K8s
要約: etcd の内容を、スナップショットに保存して戻す手順です。
`etcdctl snapshot save` で保存し、`restore` で別のディレクトリに戻します。クラスタの状態をすべて含みます。
例: `etcdctl snapshot save /backup/snap.db`
注意: 接続には、エンドポイントと証明書を指定します。
関連: etcd、kubeadm

### コントロールプレーンの HA
別名: --control-plane-endpoint
試験: K8s
要約: コントロールプレーンを、複数台で冗長にした構成です。
`kubeadm init` に、`--control-plane-endpoint` で共通のアドレスを渡します。ロードバランサーが API サーバーに振り分けます。
例: `kubeadm init --control-plane-endpoint "lb.example.com:6443"`
注意: etcd の過半数(クォーラム)が要るので、台数は奇数にします。
関連: kubeadm、クォーラム

## kubectl と設定

### kubectl
読み: キューブシーティーエル、キューブコントロール、キューブカトル
試験: K8s
要約: Kubernetes を操作するコマンドです。
Kubernetes を操作するコマンドです。`kubectl get`、`describe`、`apply`、`logs` などを使います。どのクラスタを操作するかは kubeconfig のコンテキストで決まります。
例: `kubectl get pods -A`、`kubectl describe pod web`、`kubectl logs web --previous`
注意: 試験では、作業の前に指定のコンテキストに切り替えます(`kubectl config use-context`)。
関連: kubeconfig、kube-apiserver

### kubeconfig
別名: コンテキスト
試験: K8s
要約: kubectl の接続先、ユーザー、コンテキストを書いた設定ファイルです。
kubectl が使う、クラスタの場所、認証情報、既定の Namespace をまとめたファイルです(`~/.kube/config`)。その組み合わせをコンテキストと呼び、`kubectl config use-context` で切り替えます。
例: `~/.kube/config`、`kubectl config get-contexts`、`KUBECONFIG`
注意: admin の kubeconfig はクラスタの全権限を持つので、扱いに注意します。
関連: kubectl

### kubeadm
別名: kubeadm init、kubeadm join、kubeadm token、kubeadm upgrade、kubeadm certs、kubeadm reset
読み: キューブアドム
試験: K8s
要約: Kubernetes のクラスタを作り、アップグレードするコマンドです。
Kubernetes のクラスタを作り(`kubeadm init`、`kubeadm join`)、アップグレードするための道具です。コントロールプレーンの部品は静的 Pod として動かします。
例: `kubeadm init`、`kubeadm join`、`kubeadm upgrade apply v1.37.x`、`kubeadm certs renew all`
注意: マイナーバージョンは 1 つずつ上げ、コントロールプレーンを先に上げます。
関連: 静的 Pod、コントロールプレーン

### マニフェスト
試験: K8s
要約: Kubernetes のリソースのあるべき状態を書いた YAML です。
Kubernetes のリソースを YAML で書いたファイルです。`apiVersion`、`kind`、`metadata`、`spec` を書き、`kubectl apply -f` で適用します。
例: `apiVersion`、`kind`、`metadata`、`spec`
注意: 下書きは `kubectl create … --dry-run=client -o yaml` で作ると速いです。
関連: YAML、宣言的

### jsonpath
試験: K8s
要約: kubectl の出力から、決まった項目だけを取り出す書き方です。
kubectl の出力から、決まった項目だけを取り出す書き方です。`kubectl get pod web -o jsonpath='{.status.podIP}'` のように使います。
例: `kubectl get nodes -o jsonpath='{.items[*].metadata.name}'`
注意: 一覧(List)は `.items[*]` から、1 つのリソースは `.metadata` から書きます。
関連: kubectl

### port-forward
試験: K8s
要約: 手元のポートを、Pod や Service のポートにつなぐ機能です。
`kubectl port-forward` で、手元のポートを Pod や Service のポートにつなぐ機能です。外に公開していないアプリを、手元から確かめるのに使います。
例: `kubectl port-forward svc/web 8080:80`
注意: 一時的な確認用で、外に公開する方法ではありません。
関連: kubectl、Service

### CSR(Kubernetes)
別名: CertificateSigningRequest、証明書署名要求
試験: K8s
要約: ユーザーなどの証明書を、クラスタの CA で署名してもらうリソースです。
ユーザーなどの証明書をクラスタの CA で署名してもらうための Kubernetes のリソースです。`kubectl certificate approve` で承認すると、署名された証明書を取り出せます。
例: `kubectl certificate approve alice`、`.status.certificate` を base64 で戻す
注意: 証明書ができても、権限は RBAC で別に与えます。
関連: kubeconfig、RBAC

### kubectl apply
試験: K8s
要約: マニフェストの内容に、クラスタの状態を合わせるコマンドです。
同じファイルを何度実行しても、同じ結果になります。変更だけが反映されます。ディレクトリも、`-k` で kustomize も指定できます。
例: `kubectl apply -f deploy.yaml`
注意: 存在しなければ作り、あれば更新します。`create` は、あるとエラーになります。
関連: マニフェスト、kubectl create

### kubectl create
試験: K8s
要約: リソースを、その場で作るコマンドです。
マニフェストなしで、`kubectl create deployment` のように作れます。`kubectl run` は Pod を作ります。
例: `kubectl create deployment web --image=nginx`
注意: すでにあるリソースに実行すると、エラーになります。
関連: kubectl apply、マニフェスト

### --dry-run
別名: --dry-run=client
試験: K8s
要約: 実際には作らずに、内容だけを確かめるオプションです。
`-o yaml` と合わせると、マニフェストの雛形を作れます。試験でも、雛形づくりによく使います。
例: `kubectl create deployment web --image=nginx --dry-run=client -o yaml`
注意: `client` は手元で、`server` は API サーバーで検証します。
関連: kubectl create、マニフェスト

### kubectl explain
試験: K8s
要約: リソースのフィールドの意味を、コマンドで調べる機能です。
`pod.spec.containers` のように、階層で指定します。`--recursive` で全体を見られます。
例: `kubectl explain pod.spec.containers`
注意: 試験で、ドキュメントを開かずに調べられます。
関連: マニフェスト、kubectl

### kubectl api-resources
別名: api-resources
試験: K8s
要約: クラスタで使えるリソースの種類を、一覧にするコマンドです。
名前、短縮名、apiVersion、namespace に属するか、kind が分かります。CRD で足したリソースも出ます。
例: `kubectl api-resources`
注意: 短縮名(`deploy`、`svc` など)を探すのにも使えます。
関連: CRD、kubectl explain

### kubectl edit
試験: K8s
要約: 動いているリソースを、直接変更するコマンドです。
`edit` はエディタで、`patch` は変更部分だけを、`replace` はファイル全体で置き換えます。
例: `kubectl patch deployment web -p '{"spec":{"replicas":3}}'`
注意: 直接変えた内容は、マニフェストのファイルと食い違います。
関連: kubectl apply、マニフェスト

### kubectl auth can-i
試験: K8s
要約: ある操作が、許されているかを確かめるコマンドです。
`--as` で、別のユーザーや ServiceAccount になりすまして確かめられます。RBAC の設定を確かめるのに使います。
例: `kubectl auth can-i create pods --as system:serviceaccount:dev:app`
注意: 結果は yes か no だけで、理由は出ません。
関連: RBAC、ServiceAccount

### 集約された ClusterRole
別名: aggregated ClusterRole、集約 ClusterRole
試験: K8s
要約: ほかの ClusterRole の権限を、ラベルで自動的にまとめた ClusterRole です。
組み込みの `view`、`edit`、`admin` は、これです。CRD の権限を足すときも、ラベルを付けるだけで加えられます。
例: `aggregationRule` で、`rbac.authorization.k8s.io/aggregate-to-view: "true"` を持つものを集めます。
注意: 組み込みの `cluster-admin` は、集約ではなく、すべての権限を持ちます。
関連: RBAC

### Helm リリース
別名: helm install、helm upgrade、helm rollback、helm uninstall、helm history
試験: K8s
要約: Helm でクラスタに入れた、チャートの 1 回分の導入です。
`install` で入れ、`upgrade` で更新し、`rollback` で前のリビジョンに戻します。`history` で履歴を見ます。
例: `helm upgrade --install web ./chart -n app`
注意: リリースには名前と履歴があり、`uninstall` で消します。
関連: Helm、values.yaml

### values.yaml
試験: K8s
要約: Helm のチャートに、設定の値を渡すファイルです。
チャートの既定値を、上書きします。`--set` でも、コマンドで 1 つずつ上書きできます。
例: `helm install web ./chart -f values.yaml --set replicas=3`
注意: 同じ値を複数で指定すると、後ろに書いたものが優先されます。
関連: Helm、Helm リリース

### Helm リポジトリ
別名: helm repo
試験: K8s
要約: Helm のチャートを配る置き場です。
`helm repo add` で登録し、`helm search repo` で探します。
例: `helm repo add prometheus-community https://prometheus-community.github.io/helm-charts`
注意: 登録した後は、`helm repo update` で最新の一覧を取り込みます。
関連: Helm

### helm template
試験: K8s
要約: チャートから、マニフェストを作って表示するコマンドです。
クラスタには入れません。`helm list` は、入れたリリースの一覧です。
例: `helm template web ./chart -f values.yaml`
注意: `template` は表示だけで、導入はしません。
関連: Helm、Helm リリース

### kustomization.yaml
別名: patches、namePrefix、configMapGenerator、kubectl kustomize
試験: K8s
要約: Kustomize で、何を、どう変えるかを書くファイルです。
元のマニフェストを書き換えずに、`patches` で一部を変え、`namePrefix` で名前の頭に文字を付け、`images` でイメージを替えます。`configMapGenerator` で ConfigMap を作れます。
例: `kubectl apply -k overlays/prod`
注意: `kubectl kustomize` は、展開した結果を表示するだけです。
関連: Kustomize、マニフェスト

## ワークロード

### Namespace
別名: 名前空間(Kubernetes)
読み: ネームスペース
試験: K8s
要約: クラスタの中のリソースを区切る単位です。
クラスタの中を、チームや環境ごとに区切る単位です。名前の重複を避け、権限(RBAC)や資源の上限(ResourceQuota)を Namespace ごとに決めます。
例: `kubectl get pods -n kube-system`、`kubectl create namespace dev`
注意: ノードや PV のように、Namespace に属さないリソースもあります(`kubectl api-resources --namespaced=false`)。
関連: RBAC、ResourceQuota

### ラベル
別名: selector、セレクター
試験: K8s、SC
要約: リソースに付ける、キーと値の印です。
リソースに付ける「キー=値」の印です(`app=web`)。Service や Deployment は、selector でラベルの合う Pod を選びます。ラベルが合わないと、Service のエンドポイントが空になります。
例: `app: web`、`kubectl get pods -l app=web`
注意: Service や Deployment は、ラベルの selector で Pod を選びます。綴りが違うとつながりません。
関連: Service、Deployment

### Pod
読み: ポッド
試験: K8s、SC
要約: Kubernetes で動かす最小の単位で、1 つ以上のコンテナの組です。
Kubernetes でコンテナを動かす最小の単位です。1 つ以上のコンテナが、IP アドレスとボリュームを共有します。作り直されると IP アドレスが変わります。
例: `kubectl run tmp --rm -it --image=busybox:1.37 -- sh`
注意: Pod の IP は作り直すと変わるので、通信は Service を通します。
関連: Deployment、Service

### Deployment
別名: ReplicaSet
読み: デプロイメント
試験: K8s
要約: Pod の数と版を管理し、ローリングアップデートをする仕組みです。
指定した数の Pod を動かし続け、イメージの更新をローリングアップデートで行うリソースです。実際の Pod の数は、Deployment が作る ReplicaSet が保ちます。
例: `kubectl create deployment web --image=nginx:1.27 --replicas=3`、`kubectl rollout undo`
注意: Deployment は ReplicaSet を作り、ReplicaSet が Pod を作ります。
関連: Pod、ローリングアップデート

### StatefulSet
読み: ステートフルセット
試験: K8s
要約: 名前と保存場所が固定された Pod を、順番に動かす仕組みです。
データベースのように、Pod ごとに決まった名前(`db-0`、`db-1`)と専用のストレージが必要なアプリのためのリソースです。
例: `db-0`、`db-1`、`volumeClaimTemplates`、ヘッドレス Service
注意: Pod を消しても PVC は残ります(`persistentVolumeClaimRetentionPolicy` で変えられる)。
関連: PVC、ヘッドレス Service

### DaemonSet
読み: デーモンセット
試験: K8s
要約: すべての(または選んだ)ノードに、Pod を 1 つずつ動かす仕組みです。
すべての(または選んだ)ノードに、Pod を 1 つずつ動かすリソースです。ログの収集や監視のエージェント、CNI のプラグインに使います。
例: ログの収集、監視のエージェント、CNI、kube-proxy
注意: drain のときは `--ignore-daemonsets` を付けます。
関連: ワーカーノード

### Job
別名: CronJob
読み: ジョブ
試験: K8s
要約: 終わるまで実行する処理を、Pod で動かす仕組みです。
終わるまで実行する処理のためのリソースです。Job は 1 回、CronJob は決まった時刻ごとに Job を作ります。
例: `completions`、`parallelism`、`backoffLimit`、CronJob の `schedule: "0 2 * * *"`
注意: Job の Pod の `restartPolicy` は `Never` か `OnFailure` です(`Always` は使えない)。
関連: cron

### 初期化コンテナ
別名: initContainers、サイドカー
試験: K8s
要約: メインのコンテナより先に、順番に実行して終わるコンテナです。
メインのコンテナの前に、順番に実行して終わるコンテナです。依存先を待つ、設定を用意するなどに使います。`restartPolicy: Always` を付けると、メインと一緒に動き続けるサイドカーになります。
例: データベースの準備を待つ、設定ファイルを作る
注意: `restartPolicy: Always` を付けた初期化コンテナは、サイドカーとして動き続けます。
関連: Pod

### ローリングアップデート
試験: K8s、SAA
要約: Pod を少しずつ新しい版に入れ替える更新の方法です。
古い Pod(サーバー)を少しずつ新しいものに入れ替える更新の方法です。止まる時間を作らずに更新できます。`maxSurge` と `maxUnavailable` で、入れ替えの速さを決めます。
例: `maxSurge: 1`、`maxUnavailable: 0`、`kubectl rollout status`
注意: readinessProbe がないと、準備ができる前に通信が届き、エラーになることがあります。
関連: Deployment、ロールバック

### ロールバック
試験: K8s、Terraform、SC
要約: 前の版に戻すことです。
問題のあった変更を、前の正常な版に戻すことです。Deployment は `kubectl rollout undo`、Helm は `helm rollback` で戻します。
例: `kubectl rollout history deployment/web`、`kubectl rollout undo deployment/web --to-revision=2`
注意: データベースのスキーマの変更は、アプリを戻しても戻らないので、別に計画します。
関連: ローリングアップデート

### ConfigMap
読み: コンフィグマップ
試験: K8s
要約: 設定を、イメージから分けて Pod に渡すリソースです。
設定の値やファイルを、イメージの外に置くためのリソースです。環境変数やファイルとして Pod に渡します。
例: `envFrom: - configMapRef: name: app-config`、ファイルとしてマウント
注意: 環境変数として渡した値は、ConfigMap を変えても Pod を作り直すまで変わりません。
関連: Secret、環境変数

### Secret
読み: シークレット
試験: K8s
要約: パスワードなどの秘密情報を Pod に渡すリソースです。
パスワードなどの秘密情報を Pod に渡すためのリソースです。値は Base64 で書かれているだけで暗号化ではないので、RBAC で読める人を絞り、etcd の暗号化を有効にします。
例: `kubectl create secret generic db --from-literal=password=…`
注意: base64 で書かれているだけで、暗号化ではありません。etcd の暗号化や外部の管理と組み合わせます。
関連: ConfigMap、秘密情報

### Sealed Secrets
別名: SOPS
試験: K8s
要約: Secret を暗号化した形で Git に置けるようにする道具です。
Secret を暗号化した形で Git に置けるようにする道具です。Sealed Secrets はクラスタの中のコントローラーが復号します。SOPS はファイルを KMS などの鍵で暗号化します。
例: `kubeseal < secret.yaml > sealed.yaml`、SOPS + KMS
注意: 暗号化した Secret を Git に置き、平文の Secret は置きません。
関連: Secret、GitOps

### ServiceAccount
読み: サービスアカウント
試験: K8s
要約: Pod の中のプログラムが、API サーバーを使うときの ID です。
Pod が Kubernetes の API を使うときの ID です。RBAC で権限を与えます。クラウドの権限(IAM ロール)と結び付けることもできます。
例: `serviceAccountName: ci`、`automountServiceAccountToken: false`
注意: 権限は Role と RoleBinding で、ServiceAccount に必要なものだけを与えます。
関連: RBAC、IRSA

### maxSurge と maxUnavailable
別名: maxSurge、maxUnavailable
試験: K8s
要約: ローリングアップデートの速さと、止められる数を決める設定です。
`maxSurge` は、一時的に増やせる Pod の数です。`maxUnavailable` は、同時に使えなくしてよい Pod の数です。割合でも指定できます。
例: `maxSurge: 1`、`maxUnavailable: 0`
注意: 両方を 0 にすると、検証のエラーになり、作れません。
関連: ローリングアップデート、Deployment

### kubectl rollout
別名: kubectl rollout status、kubectl rollout history、kubectl rollout restart、kubectl rollout undo
試験: K8s
要約: Deployment の更新の進み方を見たり、操作したりするコマンドです。
`status` で進み具合、`history` で履歴(`--revision` で詳細)を見ます。`pause` と `resume` で一時停止と再開、`restart` で再起動、`undo` でロールバックします。
例: `kubectl rollout status deployment/web`
注意: `restart` は、Pod を順に作り直します。
関連: Deployment、ロールバック

### envFrom と valueFrom
別名: envFrom、valueFrom、configMapKeyRef、secretKeyRef
試験: K8s
要約: ConfigMap や Secret を、環境変数として Pod に渡す書き方です。
`valueFrom` の `configMapKeyRef` や `secretKeyRef` は、キーを 1 つずつ指定します。`envFrom` は、全部のキーをまとめて渡します。
例: `envFrom: [{ configMapRef: { name: app-config } }]`
注意: 環境変数は、Pod を作り直すまで更新されません。
関連: ConfigMap、Secret

### Base64
試験: K8s、SC
要約: データを、文字だけで表す符号化の方法です。
Secret の値は、Base64 で保存されます。暗号化ではなく、誰でも元に戻せます。
例: `echo -n password | base64`
注意: Secret の値は、暗号化されていません。権限の管理と、etcd の暗号化が要ります。
関連: Secret

### Secret の種類
別名: kubernetes.io/tls、kubernetes.io/dockerconfigjson
試験: K8s
要約: Secret の、用途ごとに決まった型です。
`Opaque` は自由な値、`kubernetes.io/tls` は証明書と鍵、`kubernetes.io/dockerconfigjson` はレジストリの認証情報です。
例: `kubectl create secret docker-registry regcred --docker-server=...`
注意: 型によって、必要なキーが決まっています。
関連: Secret、レジストリ

### Immutable な Secret と ConfigMap
試験: K8s
要約: 作った後に、中身を変えられなくする設定です。
`immutable: true` を付けます。誤って変えるのを防ぎ、API サーバーの負荷も減ります。
例: `immutable: true`
注意: 変えるには、消して作り直します。
関連: ConfigMap、Secret

### etcd の暗号化
別名: EncryptionConfiguration
試験: K8s
要約: Secret を、etcd に保存するとき暗号化する設定です。
API サーバーに、`EncryptionConfiguration` のファイルを渡します。既定では、暗号化されません。
例: `--encryption-provider-config` で設定ファイルを指定します。
注意: 設定した後に、既存の Secret を書き直さないと、暗号化されません。
関連: etcd、Secret

### プローブの検査方式
別名: httpGet、tcpSocket、grpc
試験: K8s
要約: プローブが、どのように正常かを確かめるかの種類です。
`httpGet` は HTTP のステータス、`tcpSocket` はポートへの接続、`exec` はコマンドの終了コード、`grpc` は gRPC のヘルスチェックを見ます。
例: `httpGet: { path: /healthz, port: 8080 }`
注意: 種類は、アプリの性質で選びます。
関連: livenessProbe、readinessProbe

### restartPolicy
試験: K8s
要約: Pod のコンテナが終了したときに、再起動するかを決める設定です。
`Always`、`OnFailure`、`Never` があります。Deployment は `Always`、Job は `OnFailure` か `Never` です。
例: `restartPolicy: OnFailure`
注意: Deployment の Pod には、`Always` しか指定できません。
関連: Job、再起動ポリシー

### Job の再試行と並列
別名: backoffLimit、completions、parallelism
試験: K8s
要約: Job が、何回やり直し、何個の Pod を、いくつ同時に動かすかの設定です。
`backoffLimit` は失敗の再試行の上限、`completions` は成功させる数、`parallelism` は同時に動かす数です。
例: `completions: 5`、`parallelism: 2`
注意: `backoffLimit` を超えて失敗すると、Job は失敗になります。
関連: Job、restartPolicy

## スケジューリングと資源

### requests
別名: リソース要求
試験: K8s、SC
要約: スケジューリングのときに、ノードに確保を求める CPU とメモリの量です。
コンテナが必要とする CPU とメモリの量の申告です。スケジューラーは、ノードの requests の合計で空きを判断します。HPA の使用率の計算の基準にもなります。
例: `resources.requests.cpu: 250m`、`memory: 256Mi`
注意: スケジューラーは実際の使用量ではなく、requests の合計で空きを判断します。
関連: limits、kube-scheduler、HPA

### limits
別名: リソース制限
試験: K8s、Docker
要約: コンテナが使える CPU とメモリの上限です。
コンテナが使える CPU とメモリの上限です。メモリの上限を超えると OOMKilled で強制終了され、CPU の上限を超えると速度が抑えられます(スロットリング)。
例: `resources.limits.memory: 512Mi`
注意: メモリの上限を超えると OOMKilled、CPU は上限で抑えられる(スロットリング)だけです。
関連: requests、OOMKilled、cgroups

### OOMKilled
別名: OOM
試験: K8s、Docker
要約: メモリの上限を超えて、コンテナが強制終了された状態です。
メモリの上限を超えて、カーネルにプロセスを強制終了されたことです。終了ステータスは 137 になります。
例: `kubectl describe pod` の `Reason: OOMKilled`、`Exit Code: 137`
注意: 上限を上げるか、アプリのメモリの使い方を直します。
関連: limits、終了ステータス

### QoS クラス
試験: K8s
要約: requests と limits の書き方で決まる、Pod の優先度の区分です。
requests と limits の決め方による、Pod の区分です。Guaranteed(全コンテナで requests と limits が同じ)、Burstable、BestEffort(何も決めていない)があり、資源が足りないときは BestEffort から追い出されます。
例: Guaranteed(requests = limits)、Burstable、BestEffort(どちらもなし)
注意: ノードのメモリが足りないとき、BestEffort から先に追い出されます。
関連: requests、limits

### Evicted
試験: K8s
要約: ノードの資源が足りず、kubelet が Pod を追い出した状態です。
ノードのメモリやディスクが足りなくなり、kubelet が Pod を追い出した状態です。追い出す順番は QoS クラスと使用量で決まります。
例: `kubectl get pods` の `Evicted`、`DiskPressure`、`MemoryPressure`
注意: 追い出された Pod は自動では消えないので、原因を直した後に片付けます。
関連: kubelet、QoS クラス

### taint
別名: toleration、NoSchedule、NoExecute、PreferNoSchedule
読み: テイント
試験: K8s
要約: ノードに付けて、合う toleration のない Pod を置かせない印です。
ノードに付けて、合う toleration を持たない Pod を置かせないようにする印です。toleration は「置いてもよい」という許可で、そのノードに引き寄せはしません。
例: `kubectl taint nodes node1 dedicated=gpu:NoSchedule`
注意: toleration は置いてもよいという許可で、そのノードに引き寄せはしません。
関連: kube-scheduler、nodeAffinity

### nodeAffinity
別名: nodeSelector、affinity
試験: K8s
要約: ノードのラベルで、Pod を置くノードを選ぶ設定です。
Pod を、決まったラベルのノードに置くための条件です。簡単な条件は nodeSelector で書けます。
例: `requiredDuringSchedulingIgnoredDuringExecution`、`nodeSelector: {disktype: ssd}`
注意: required は条件に合わなければ Pending、preferred は合わなくても置きます。
関連: taint、ラベル

### Pod のアフィニティ
別名: podAffinity、podAntiAffinity
試験: K8s
要約: ほかの Pod の近く(または離れた所)に Pod を置く設定です。
ほかの Pod がいるノード(またはゾーン)に、近づけたり(podAffinity)、離したり(podAntiAffinity)して Pod を置く設定です。レプリカを別々のノードに分けるのに使います。
例: `podAntiAffinity` でレプリカを別のノードに分ける
注意: `topologyKey` で、ノード単位かゾーン単位かを決めます。
関連: nodeAffinity、topologySpreadConstraints

### topologySpreadConstraints
別名: maxSkew、topologyKey
試験: K8s
要約: Pod をゾーンやノードに均等に散らす設定です。
同じアプリの Pod を、ゾーンやノードに均等に散らして置くための設定です。1 つのゾーンが止まっても、全部が止まらないようにします。
例: `maxSkew: 1`、`topologyKey: topology.kubernetes.io/zone`
注意: `whenUnsatisfiable: DoNotSchedule` だと、均等にできないときに Pending になります。
関連: アベイラビリティーゾーン、冗長化

### PriorityClass
別名: プリエンプション
試験: K8s
要約: Pod の優先度を決めるリソースです。
Pod の優先度を決めるリソースです。資源が足りないとき、優先度の高い Pod のために、低い Pod を追い出すことがあります(プリエンプション)。
例: `value: 1000000`、`priorityClassName: critical`
注意: 優先度の高い Pod は、置けないときに低い Pod を追い出すことがあります(プリエンプション)。
関連: kube-scheduler

### ResourceQuota
別名: LimitRange
試験: K8s
要約: Namespace の中で使える資源の合計に上限を付けるリソースです。
ResourceQuota は、Namespace 全体で使える CPU、メモリ、Pod の数などの合計の上限です。LimitRange は、1 つのコンテナや Pod の既定値と、最小と最大を決めます。
例: `requests.cpu: "10"`、`pods: "50"`、LimitRange で既定値を付ける
注意: CPU やメモリの ResourceQuota があると、requests を書かない Pod は作れません。
関連: Namespace、requests

### drain
別名: cordon
読み: ドレイン
試験: K8s
要約: ノードの Pod を退避させ、新しい Pod も置かれないようにする操作です。
保守のために、ノードの Pod を退避させることです(`kubectl drain`)。cordon は新しい Pod を置かないようにするだけで、今の Pod は残ります。終わったら uncordon で戻します。
例: `kubectl drain node2 --ignore-daemonsets --delete-emptydir-data`、`kubectl uncordon node2`
注意: cordon は新しい Pod を止めるだけで、今の Pod は動いたままです。
関連: PodDisruptionBudget

### PodDisruptionBudget
別名: PDB、minAvailable
試験: K8s
要約: drain などで、同時に止めてよい Pod の数を制限するリソースです。
ノードの drain のような計画的な中断のときに、同時に止めてよい Pod の数を制限するリソースです。ノードの故障のような計画外の停止は防げません。
例: `minAvailable: 2` または `maxUnavailable: 1`
注意: replicas と同じ数を minAvailable にすると、drain が永遠に進みません。
関連: drain

### nodeName
試験: K8s
要約: Pod を置くノードを、名前で直接指定する設定です。
スケジューラーを通りません。ノードの条件や空きは確かめられません。
例: `nodeName: worker-1`
注意: 置けない場合も、スケジューラーは助けません。ふつうは nodeAffinity か nodeSelector を使います。
関連: nodeAffinity、kube-scheduler

## 健全性と障害

### livenessProbe
試験: K8s
要約: コンテナが生きているかを調べ、失敗したら再起動するプローブです。
コンテナが生きているかを確かめる仕組みです。続けて失敗すると、kubelet がコンテナを再起動します。
例: `httpGet: {path: /healthz, port: 8080}`、`periodSeconds: 10`
注意: 依存先まで調べると、依存先の障害で全部のコンテナが再起動を繰り返します。
関連: readinessProbe、startupProbe

### readinessProbe
試験: K8s
要約: コンテナが通信を受けられるかを調べ、失敗の間は Service から外すプローブです。
コンテナが通信を受けられる状態かを確かめる仕組みです。失敗すると、Service の振り分け先から外されます(再起動はしません)。
例: READY が `0/1` で、エンドポイントに入らない
注意: 失敗しても再起動はしません。再起動するのは livenessProbe です。
関連: livenessProbe、EndpointSlice

### startupProbe
試験: K8s
要約: 起動に時間のかかるアプリが立ち上がるまで、ほかのプローブを待たせるプローブです。
起動が終わったかを確かめる仕組みです。成功するまで、liveness と readiness の確認を止めるので、起動の遅いアプリが再起動され続けるのを防げます。
例: `failureThreshold: 30`、`periodSeconds: 10`(最大 300 秒待つ)
注意: 起動が遅いのを livenessProbe の待ち時間だけで調整すると、障害の発見も遅れます。
関連: livenessProbe

### preStop
試験: K8s
要約: コンテナを止める前に実行するフックです。
コンテナを止める前に実行するフックです。数秒待って、Service の振り分けから外れるのを待つのによく使います。
例: `lifecycle.preStop.exec.command: ["sleep", "5"]`
注意: preStop の時間も `terminationGracePeriodSeconds`(既定 30 秒)に含まれます。
関連: グレースフルシャットダウン

### CrashLoopBackOff
別名: ImagePullBackOff
試験: K8s
要約: コンテナが起動してすぐ終わることを繰り返し、待ってから再起動している状態です。
CrashLoopBackOff は、コンテナが起動してすぐ終わることを繰り返し、待ってから再起動している状態です。原因は `kubectl logs --previous` で見ます。ImagePullBackOff は、イメージの取得に失敗して待っている状態です。
例: `kubectl logs web --previous`、`kubectl describe pod web`
注意: ImagePullBackOff は、イメージを取得できない状態で、原因が違います。
関連: kubectl、イメージ

### CreateContainerConfigError
試験: K8s
要約: 参照している ConfigMap や Secret がなく、コンテナを作れない状態です。
コンテナを作る前の設定の段階で失敗した状態です。参照している ConfigMap や Secret、そのキーがないときによく起きます。`kubectl describe pod` のイベントで原因を見ます。
例: `Error: secret "db-pass" not found`
注意: ConfigMap と Secret は、Pod と同じ Namespace に作ります。
関連: ConfigMap、Secret、イベント

### Pending
別名: NotReady
試験: K8s
要約: Pod がまだノードに置かれていない状態です。
Pending は、Pod がまだノードに置かれていない(または準備中の)状態です。資源の不足、taint、PVC が多い原因で、`kubectl describe pod` の Events で理由が分かります。NotReady はノードが使えない状態で、kubelet や CNI を疑います。
例: `0/3 nodes are available: 2 Insufficient memory`、PVC が Bound でない
注意: `kubectl describe pod` のイベントに、置けない理由がノードの数ごとに出ます。
関連: kube-scheduler、kubelet

### イベント
別名: Event、kubectl get events
試験: K8s、SC
要約: Kubernetes の中で起きた出来事の記録です。
Kubernetes のリソースに起きた出来事の記録です(スケジュール、イメージの取得、probe の失敗など)。既定では 1 時間ほどしか残りません。
例: `kubectl get events -n prod --sort-by=.metadata.creationTimestamp`
注意: 既定で 1 時間しか残らないので、障害の後の調査には外部に集めておきます。
関連: Pending、kubectl

### エフェメラルコンテナ
別名: kubectl debug
試験: K8s
要約: 動いている Pod に、調べるために一時的に足すコンテナです。
動いている Pod に、調べるために一時的に足すコンテナです。シェルのないイメージのコンテナを調べるのに使います。
例: `kubectl debug -it web --image=busybox:1.37 --target=app`
注意: シェルのない distroless のイメージを調べるときに使います。
関連: distroless

### crictl
試験: K8s
要約: ノードで、CRI のコンテナランタイムを直接操作するコマンドです。
ノードで、CRI のコンテナランタイムを直接操作するコマンドです。API サーバーが止まって kubectl が使えないときに、`crictl ps -a` や `crictl logs` でコンテナを調べます。
例: `crictl ps -a`、`crictl logs <ID>`、`crictl images`
注意: API サーバーが止まっていても使えるので、コントロールプレーンの障害の調査に使います。
関連: CRI、静的 Pod

### terminationGracePeriodSeconds
試験: K8s
要約: Pod を止めるとき、SIGKILL までに待つ秒数です。
既定は 30 秒です。まず SIGTERM を送り、この時間がたっても終わらなければ、SIGKILL で強制終了します。
例: `terminationGracePeriodSeconds: 60`
注意: preStop の処理の時間も、この秒数に含まれます。
関連: preStop、グレースフルシャットダウン

### CPU スロットリング
別名: CPU throttling
試験: K8s
要約: CPU の limits に達して、処理が一時的に遅くされることです。
強制終了はされず、遅くなります。メモリの limits を超えたときの OOMKilled とは違います。
例: 応答が遅いのに、メモリは足りている場合に疑います。
注意: limits を小さくしすぎると、遅くなります。
関連: limits、requests

### kubectl describe
別名: kubectl describe node、kubectl describe pod
試験: K8s
要約: リソースの詳しい状態と、最近のイベントを表示するコマンドです。
Pod では、状態の理由や再起動の履歴が出ます。ノードでは、`Conditions` で不調の種類を確かめます。
例: `kubectl describe pod web-0`
注意: 原因は、末尾の Events に出ることが多いです。
関連: イベント、kubectl logs

### kubectl logs
別名: --previous
試験: K8s
要約: Pod のコンテナのログを表示するコマンドです。
`-c` でコンテナ、`-f` で追い続け、`--previous` で再起動前のコンテナのログを見ます。`--tail` や `--since` で絞り、`-l` でラベルを指定できます。
例: `kubectl logs web-0 -c app --previous`
注意: 再起動を繰り返す Pod の原因は、`--previous` に残ります。
関連: kubectl describe、CrashLoopBackOff

### /var/log/pods
別名: /var/log/containers
試験: K8s
要約: ノードの上で、コンテナのログが置かれるディレクトリです。
API サーバーが動かないときに、ノードに入って、ログを直接見るために使います。
例: `/var/log/pods/<namespace>_<pod>_<uid>/`
注意: `kubectl logs` が使えないときの手段です。
関連: kubectl logs、kubelet

### kubelet の設定ファイル
別名: /var/lib/kubelet/config.yaml
試験: K8s
要約: kubelet の動きを決める、ノード上の設定ファイルです。
kubeadm で作ったクラスタでは、`/var/lib/kubelet/config.yaml` にあります。`clusterDNS` もここにあります。
例: kubelet が起動しないときに、このファイルを確かめます。
注意: 変更した後は、kubelet を再起動します。
関連: kubelet、kubeadm

### Allocatable
試験: K8s
要約: ノードの資源のうち、Pod に割り当てられる量です。
ノードの全体から、システム用の分を引いた量です。`kubectl describe node` で、Allocatable と、すでに割り当てた量(Allocated resources)を比べられます。
例: Pod が Pending のとき、requests に対して、Allocatable に空きがあるかを見ます。
注意: Allocated は、実際の使用量ではなく、requests の合計です。
関連: requests、kubectl describe

### kubectl top
別名: kubectl top node、kubectl top pod
試験: K8s
要約: ノードや Pod の、CPU とメモリの使用量を表示するコマンドです。
Metrics API を通して取得します。`--containers` でコンテナごと、`--sort-by` で並べ替えられます。
例: `kubectl top pod --sort-by=memory`
注意: metrics-server が入っていないと動きません。
関連: metrics-server、Metrics API

### Metrics API
別名: metrics.k8s.io
試験: K8s
要約: ノードや Pod の資源の使用量を、取得するための API です。
metrics-server が提供します。`kubectl top` と HPA が使います。
例: `kubectl get --raw /apis/metrics.k8s.io/v1beta1/nodes`
注意: 履歴は持たず、直近の値だけです。
関連: metrics-server、HPA

### cAdvisor
試験: K8s
要約: コンテナの資源の使用量を集める、kubelet に組み込まれた部品です。
CPU、メモリ、ネットワーク、ディスクの値を集めます。metrics-server や Prometheus が、これを読みます。
例: kubelet のメトリクスとして、コンテナごとの使用量が出ます。
注意: 長い期間の履歴は、持ちません。
関連: kubelet、metrics-server

## ネットワーク

### Service
別名: kubectl expose
読み: サービス
試験: K8s、SC
要約: Pod の集まりに、変わらない IP アドレスと DNS の名前を付けるリソースです。
ラベルで選んだ Pod の集まりに、変わらない仮想の IP アドレスと DNS の名前を与え、通信を振り分けるリソースです。種類に ClusterIP(既定、クラスタの中だけ)、NodePort、LoadBalancer があります。
例: `port: 80`、`targetPort: 8080`、`selector: {app: web}`
注意: つながらないときは、まずエンドポイントがあるか(selector と Ready)を確かめます。
関連: kube-proxy、EndpointSlice、ラベル

### NodePort
別名: ClusterIP、LoadBalancer
試験: K8s
要約: 各ノードの決まったポートで受けて、Service に届ける種類です。
Service の種類です。ClusterIP(既定)はクラスタの中だけで使えます。NodePort は全ノードの決まったポート(30000〜32767)で外から受けます。LoadBalancer はクラウドのロードバランサーを作ります。
例: `type: NodePort`、`nodePort: 30080`(30000〜32767)
注意: ClusterIP はクラスタの中だけ、LoadBalancer はクラウドのロードバランサーを作ります。
関連: Service

### ヘッドレス Service
試験: K8s
要約: 仮想の IP を持たず、DNS で Pod の IP を直接返す Service です。
仮想の IP アドレスを持たない(`clusterIP: None`)Service です。DNS で各 Pod の IP アドレスを直接返すので、StatefulSet で Pod ごとの名前を使うときに必要です。
例: `clusterIP: None`、`db-0.db.prod.svc.cluster.local`
注意: StatefulSet の Pod に、名前で 1 つずつ届くようにするのに使います。
関連: Service、StatefulSet

### EndpointSlice
別名: エンドポイント
試験: K8s
要約: Service の届け先の Pod の IP とポートの一覧です。
Service の振り分け先になる、Ready の Pod の IP アドレスとポートの一覧です。空なら、selector とラベルが合っていないか、Pod が Ready ではありません。
例: `kubectl get endpointslices -l kubernetes.io/service-name=web`
注意: 空なら、selector が合っていないか、Pod が Ready ではありません。
関連: Service、readinessProbe

### Ingress
別名: Ingress コントローラー
読み: イングレス
試験: K8s、SC
要約: HTTP の通信を、ホスト名やパスで Service に振り分けるリソースです。
クラスタの外からの HTTP と HTTPS の通信を、ホスト名やパスで Service に振り分けるリソースです。実際に通信を受けて動かすのは Ingress コントローラーで、これがないと何も起きません。
例: `pathType: Prefix`、`ingressClassName: nginx`、TLS の Secret
注意: Ingress コントローラーを入れないと動きません。Ingress NGINX は 2026 年 3 月に保守が終わりました。
関連: Gateway API、Service

### Gateway API
別名: HTTPRoute、parentRefs、backendRefs
読み: ゲートウェイエーピーアイ
試験: K8s
要約: Ingress の後継の、役割ごとに分けたリソースで通信を振り分ける仕組みです。
Ingress の後継の、外からの通信を管理する API です。GatewayClass(実装)、Gateway(入口)、HTTPRoute(振り分けのルール)と、役割ごとにリソースが分かれています。重みで通信の割合も決められます。
例: GatewayClass、Gateway、HTTPRoute
注意: インフラの担当が Gateway を、アプリの担当が HTTPRoute を管理する、という分担ができます。
関連: Ingress

### CoreDNS
別名: Corefile
読み: コアディーエヌエス
試験: K8s
要約: クラスタの中の DNS のサーバーです。
クラスタの中の DNS のサーバーです。`Service 名.Namespace.svc.cluster.local` の名前を解決します。設定(Corefile)は kube-system の ConfigMap `coredns` にあります。
例: `web.prod.svc.cluster.local`、ConfigMap `coredns` の Corefile
注意: NetworkPolicy で送信を止めると、DNS(53 番)も止まり、名前で接続できなくなります。
関連: DNS、Service

### ndots
試験: K8s
要約: 名前の中のドットが少ないと、検索用のドメインを付けて探す、DNS のクライアントの設定です。
名前の中のドットがこの数より少ないと、検索用のドメインを順に付けて問い合わせる、という DNS のクライアントの設定です。Pod の既定は 5 なので、外の名前を引くと余計な問い合わせが増えることがあります。
例: Pod の `/etc/resolv.conf` の `options ndots:5`
注意: 外の名前の最後に `.` を付けるか、`dnsConfig` で ndots を小さくすると、余計な問い合わせが減ります。
関連: CoreDNS、DNS

### NetworkPolicy
別名: podSelector、namespaceSelector、ネットワークポリシー
読み: ネットワークポリシー
試験: K8s、SC
要約: Pod の間の通信を、ラベルやアドレスで制限するリソースです。
Pod の間の通信を、ラベルや Namespace で許可するルールです。ある Pod を選ぶポリシーができると、その Pod には許可した通信しか届かなくなります。守らせるのは CNI プラグインです。
例: `podSelector: {}` と `policyTypes: [Ingress]` で全部の受信を拒否
注意: 対応した CNI が必要です。kind の既定の CNI は NetworkPolicy に対応していません。
関連: CNI プラグイン、ラベル

### Pod のネットワーク名前空間
試験: K8s
要約: Pod の中のコンテナが共有する、ネットワークの空間です。
多くのランタイムでは、この空間を保つために、`pause` という小さなコンテナが使われます。同じ IP アドレスとポートを使い、`localhost` で互いにつながります。
例: 同じ Pod の 2 つのコンテナは、`localhost:8080` で通信します。
注意: 同じ Pod の中では、ポートが衝突しないようにします。
関連: Pod、namespace

### ExternalName
試験: K8s
要約: Service の名前を、外部の DNS 名に置き換える種類です。
ClusterIP を持たず、CNAME を返します。クラスタ内から、外のサービスを、Service の名前で呼べます。
例: `type: ExternalName` と `externalName: db.example.com`
注意: プロキシはしないので、ポートの変換はできません。
関連: Service、CoreDNS

### sessionAffinity
試験: K8s
要約: 同じ利用者の通信を、同じ Pod に送り続ける設定です。
`ClientIP` にすると、送信元の IP で決めます。
例: `sessionAffinity: ClientIP`
注意: 負荷が偏ることがあります。
関連: Service

### externalTrafficPolicy
試験: K8s
要約: 外からの通信を、どのノードの Pod に送るかを決める設定です。
`Local` は、そのノードの Pod にだけ送り、送信元 IP が残ります。`Cluster` は、ほかのノードにも送ります。
例: `externalTrafficPolicy: Local`
注意: `Local` のとき、Pod がないノードは、通信を受けません。
関連: NodePort、Service

### default deny
別名: デフォルト拒否
試験: K8s、SC
要約: NetworkPolicy で、すべての通信を拒否する基本の設定です。
空の `podSelector` で全 Pod を選び、許可の規則を書かないことで、通信を止めます。その上に、必要な許可だけを足します。
例: `podSelector: {}` と `policyTypes: [Ingress]`
注意: policyTypes を書かないと Ingress だけが対象になり、Egress(外向き)は止まりません。
関連: NetworkPolicy

### IngressClass
別名: ingressClassName
試験: K8s
要約: どの Ingress コントローラーが、その Ingress を扱うかを決める設定です。
Ingress の `ingressClassName` で指定します。コントローラーが複数あるときに使います。
例: `ingressClassName: nginx`
注意: 既定の IngressClass がないときに指定しないと、どのコントローラーも扱わないことがあります。
関連: Ingress

### pathType
試験: K8s
要約: Ingress で、パスの一致のさせ方を決める設定です。
`Prefix` は前方一致(パスの区切りごと)、`Exact` は完全一致です。
例: `path: /api`、`pathType: Prefix`
注意: `Prefix` の `/api` は、`/apis` には一致しません。
関連: Ingress

### GatewayClass
試験: K8s
要約: Gateway API で、どの実装が Gateway を扱うかを決めるリソースです。
Ingress の IngressClass にあたります。クラスタを管理する人が用意します。
例: `gatewayClassName: example` を Gateway に書きます。
注意: Gateway と HTTPRoute は、`parentRefs` と `backendRefs` でつながります。
関連: Gateway API、IngressClass

### Service の DNS 名
別名: svc.cluster.local
試験: K8s
要約: Service に付く、クラスタ内の名前です。
`<サービス>.<namespace>.svc.cluster.local` の形です。同じ namespace なら、サービス名だけでも引けます。
例: `web.app.svc.cluster.local`
注意: 別の namespace の Service は、`web.app` のように namespace まで書きます。
関連: CoreDNS、Service

### Pod の DNS 名
試験: K8s
要約: Pod の IP アドレスから作られる、クラスタ内の名前です。
`10-1-2-3.<namespace>.pod.cluster.local` のように、IP のドットをハイフンにします。
例: IP が `10.1.2.3` の Pod は、`10-1-2-3.app.pod.cluster.local`
注意: Pod の IP は変わるので、ふつうは Service の名前を使います。
関連: Service の DNS 名、CoreDNS

### kube-dns
試験: K8s
要約: CoreDNS の前に置かれる、DNS 用の Service の名前です。
`kube-system` にあり、Pod の `/etc/resolv.conf` の DNS サーバーが、この ClusterIP を指します。kubelet の `clusterDNS` で指定します。
例: `kubectl -n kube-system get svc kube-dns`
注意: 中身は CoreDNS ですが、Service の名前は `kube-dns` のままです。
関連: CoreDNS、kubelet の設定ファイル

### dnsPolicy
別名: ClusterFirst
試験: K8s
要約: Pod が使う DNS の方式を決める設定です。
既定の `ClusterFirst` は、クラスタの DNS を先に使い、解決できない名前を外へ回します。`Default` は、ノードの設定を使います。
例: `dnsPolicy: ClusterFirst`
注意: `Default` という名前ですが、既定ではありません。
関連: CoreDNS、kube-dns

### targetPort
試験: K8s
要約: Service が、Pod のどのポートに送るかを決める設定です。
`port` は Service が受けるポートです。`targetPort` が、Pod のコンテナが待ち受けるポートと違うと、つながりません。
例: `port: 80`、`targetPort: 8080`
注意: つながらないときは、まず `targetPort` を疑います。
関連: Service、EndpointSlice

## ストレージ

### emptyDir
別名: hostPath
試験: K8s
要約: Pod が動いている間だけ使える、一時的なボリュームです。
emptyDir は、Pod と同じ寿命の空のボリュームで、Pod のコンテナ同士でファイルを共有するのに使います。hostPath はノードのディレクトリをそのまま見せるボリュームで、危険なので普通のアプリでは使いません。
例: 同じ Pod のコンテナの間でファイルを共有する、`medium: Memory`
注意: Pod が消えると中身も消えます。
関連: ボリューム

### PV
別名: PersistentVolume
試験: K8s
要約: クラスタで使える、実際のストレージを表すリソースです。
クラスタで使える、実際のストレージ(容量、アクセスモード、場所)を表すリソースです。管理者が作るか、StorageClass で自動で作られます。
例: `capacity: 10Gi`、`accessModes`、`persistentVolumeReclaimPolicy`
注意: PV はクラスタのリソースで、Namespace に属しません。
関連: PVC、StorageClass

### PVC
別名: PersistentVolumeClaim
試験: K8s
要約: Pod が使うストレージを、大きさとアクセスモードで要求するリソースです。
「この容量とモードのストレージがほしい」という要求のリソースです。条件に合う PV と 1 対 1 で結び付き(Bound)、Pod は PVC を名前で指定して使います。
例: `resources.requests.storage: 10Gi`、Pod の `persistentVolumeClaim.claimName`
注意: Pending のままなら、StorageClass の名前や、合う PV があるかを確かめます。
関連: PV、StorageClass、アクセスモード

### StorageClass
別名: 動的プロビジョニング
読み: ストレージクラス
試験: K8s
要約: PVC に合わせて、PV を自動で作るための設定です。
PVC が作られたときに、どの CSI ドライバーで、どんなディスクを自動で作るかを決めるリソースです。
例: `provisioner: ebs.csi.aws.com`、`volumeBindingMode: WaitForFirstConsumer`
注意: 既定の StorageClass がないと、`storageClassName` を書かない PVC は Pending のままです。
関連: PVC、PV

### アクセスモード
別名: ReadWriteOnce、ReadWriteMany、ReadWriteOncePod
試験: K8s
要約: ボリュームを、どのノードから読み書きできるかの決まりです。
ボリュームをどうマウントできるかです。ReadWriteOnce(RWO)は 1 つのノードから読み書き、ReadWriteMany(RWX)は多くのノードから読み書き、ReadWriteOncePod は 1 つの Pod だけです。
例: ReadWriteOnce(RWO)、ReadOnlyMany(ROX)、ReadWriteMany(RWX)、ReadWriteOncePod
注意: EBS のようなブロックのストレージは、普通 RWO だけです。複数のノードから書くなら EFS などを使います。
関連: PVC

### reclaimPolicy
別名: Retain、回収の方針、Recycle
試験: K8s
要約: PVC を消したときに、PV と中のデータをどうするかの決まりです。
PVC を消したときに、PV と実際のディスクをどうするかの設定です。Delete は一緒に消し(動的プロビジョニングの既定)、Retain はデータを残します。
例: Delete(動的プロビジョニングの既定)、Retain(残す)
注意: 大事なデータの StorageClass は Retain にし、誤って消してもデータを残します。
関連: PV、PVC

### VolumeSnapshot
試験: K8s
要約: PVC の中身のスナップショットを取るリソースです。
PVC の中身のスナップショットを取るための Kubernetes のリソースです。CSI のドライバーが対応している必要があります。
例: VolumeSnapshotClass、`dataSource` でスナップショットから PVC を作る
注意: CSI のドライバーと snapshot-controller が対応している必要があります。
関連: CRI、PVC

### Velero
読み: ベレロ
試験: K8s
要約: Kubernetes のリソースとボリュームをまとめてバックアップし、復元する道具です。
Kubernetes のリソースとボリュームを、まとめてバックアップし、別のクラスタにも復元できる道具です。
例: `velero backup create prod-daily --include-namespaces prod`
注意: etcd のバックアップはクラスタ全体、Velero は Namespace やアプリの単位で戻せます。
関連: etcd、VolumeSnapshot

### projected ボリューム
別名: projected
試験: K8s
要約: 複数の元を、1 つのディレクトリにまとめて取り付けるボリュームです。
ConfigMap、Secret、ServiceAccount のトークンなどを、1 か所に並べられます。
例: `volumes: [{ name: all, projected: { sources: [...] } }]`
注意: 取り付け先のパスが同じだと衝突します。
関連: ConfigMap、Secret

### claimRef
試験: K8s
要約: PV が、どの PVC に割り当てられているかを示す欄です。
PV が Released のときは、`claimRef` を消すと、再び使えます。
例: `kubectl patch pv pv1 -p '{"spec":{"claimRef":null}}'`
注意: 中のデータは、そのまま残っています。
関連: PV、reclaimPolicy

### volumeClaimTemplates
試験: K8s
要約: StatefulSet が、Pod ごとの PVC を自動で作るための雛形です。
Pod ごとに別の PVC が作られ、Pod を作り直しても、同じ PVC につながります。
例: StatefulSet `web` の `volumeClaimTemplates` に `data` を書くと、`data-web-0` が作られます。
注意: StatefulSet を消しても、PVC は残ります。
関連: StatefulSet、PVC

### 既定の StorageClass
別名: is-default-class
試験: K8s
要約: PVC に storageClassName がないとき、使われる StorageClass です。
アノテーション `storageclass.kubernetes.io/is-default-class: "true"` で決めます。`storageClassName: ""` と書くと、動的な作成を使いません。
例: `kubectl get storageclass` で `(default)` が付くものです。
注意: `""` と、書かないことは、動きが違います。
関連: StorageClass、PVC

### volumeBindingMode
別名: WaitForFirstConsumer
試験: K8s
要約: PVC を、いつ PV に結び付けるかを決める設定です。
`Immediate` は、すぐ結びます。`WaitForFirstConsumer` は、使う Pod が置かれるまで待ちます。
例: `volumeBindingMode: WaitForFirstConsumer`
注意: ゾーンのあるディスクでは、Pod の置き場所に合わせるため、`WaitForFirstConsumer` にします。
関連: StorageClass、PVC

### allowVolumeExpansion
試験: K8s
要約: 作った後に、PVC の容量を増やせるようにする設定です。
StorageClass に `true` を書きます。PVC の `requests.storage` を大きくします。
例: `allowVolumeExpansion: true`
注意: 増やせても、小さくはできません。
関連: StorageClass、PVC

## セキュリティと権限

### RBAC
別名: ロールベースのアクセス制御、Role、ClusterRole、RoleBinding、ClusterRoleBinding
試験: K8s、SC
要約: 誰が何をしてよいかを、Role と RoleBinding で決める仕組みです。
Kubernetes の認可の仕組みです。Role(Namespace の中の権限)や ClusterRole(クラスタ全体の権限)を作り、RoleBinding や ClusterRoleBinding でユーザーや ServiceAccount に結び付けます。許可だけを書きます。
例: `kubectl create role pod-reader --verb=get,list --resource=pods`、`kubectl auth can-i`
注意: 許可だけを書きます。拒否の規則はありません。
関連: 認可、ServiceAccount

### Pod Security Admission
別名: Pod Security Standards、PSA
試験: K8s
要約: Namespace のラベルで、Pod の安全の基準を強制する仕組みです。
Namespace のラベルで、Pod の安全の基準(privileged、baseline、restricted)を守らせる仕組みです。古い PodSecurityPolicy の代わりです。
例: `pod-security.kubernetes.io/enforce: restricted`
注意: 基準は privileged、baseline、restricted の 3 つです。PSP は v1.25 で削除されました。
関連: securityContext

### securityContext
別名: runAsNonRoot、runAsUser、allowPrivilegeEscalation
試験: K8s
要約: Pod やコンテナの、実行するユーザーや権限の設定です。
Pod やコンテナを動かすユーザー、権限の昇格の禁止、ケーパビリティ、読み取り専用のファイルシステムなどを決める設定です。
例: `runAsNonRoot: true`、`readOnlyRootFilesystem: true`、`allowPrivilegeEscalation: false`
注意: restricted の基準を満たすには、ケーパビリティを `drop: ["ALL"]` にします。
関連: Pod Security Admission、ケーパビリティ

### IRSA
別名: EKS Pod Identity
試験: K8s、SAA
要約: EKS で、Pod ごとに IAM ロールを使えるようにする仕組みです。
EKS で、ServiceAccount に IAM ロールを結び付け、Pod に一時的な AWS の認証情報を渡す仕組みです。アクセスキーを Pod に置かずに済みます。
例: ServiceAccount の注釈 `eks.amazonaws.com/role-arn`、EKS Pod Identity
注意: ノードの IAM ロールに広い権限を付けると、ノードのすべての Pod がその権限を持ってしまいます。
関連: ServiceAccount、IAM ロール

### pivot_root
試験: LinuC3SS
要約: マウント名前空間の中で、ルートファイルシステムを入れ替えるコマンドです。
新しいルートと、古いルートの移し先を指定します。コンテナのランタイムが、コンテナのルートを設定するときに使います。新しいルートは、マウントポイントである必要があります。
例: `pivot_root /newroot /newroot/oldroot`
注意: `chroot` は見えるルートを変えるだけで、`pivot_root` はルートそのものを入れ替えます。どちらも、これだけでは安全な隔離になりません。
関連: chroot、namespace

### PodSecurityPolicy
別名: PSP
試験: K8s
要約: 以前あった、Pod の安全性を決める仕組みで、v1.25 で削除されました。
今は、Pod Security Admission が代わりです。
例: v1.25 より前のクラスタで使われていました。
注意: 今のクラスタには、ありません。
関連: Pod Security Admission

## スケールと運用

### HPA
別名: HorizontalPodAutoscaler、minReplicas、maxReplicas、kubectl autoscale、averageUtilization
試験: K8s
要約: 負荷に合わせて、Pod の数を自動で増やしたり減らしたりする仕組みです。
CPU の使用率などに合わせて、Pod の数を自動で増やしたり減らしたりするリソースです。metrics-server と、Pod の requests が必要です。
例: `kubectl autoscale deployment web --cpu-percent=60 --min=2 --max=10`
注意: 使用率は requests に対する割合なので、requests を書かないと計算できません。
関連: スケーリング、requests、metrics-server

### VPA
別名: VerticalPodAutoscaler
試験: K8s
要約: 使用量に合わせて、Pod の requests と limits を自動で変える仕組みです。
Pod の実際の使用量から、requests と limits の適切な値を推奨したり、自動で変えたりする仕組みです。
例: `updateMode: "Off"` で推奨の値だけを見る
注意: 同じ指標(CPU)で HPA と一緒に使うと、互いに打ち消し合います。
関連: requests、HPA

### metrics-server
試験: K8s
要約: ノードと Pod の CPU とメモリの使用量を集める部品です。
各ノードの kubelet から、今の CPU とメモリの使用量を集める部品です。`kubectl top` と HPA で使います。長期間の履歴は持ちません。
例: `kubectl top nodes`、`kubectl top pods --sort-by=memory`
注意: 入っていないと `kubectl top` と HPA が使えません。
関連: HPA、Prometheus

### Cluster Autoscaler
別名: Karpenter
読み: クラスターオートスケーラー
試験: K8s
要約: Pending の Pod があると、ノードを自動で足す仕組みです。
資源が足りずに Pending の Pod があるとノードを増やし、空いたノードを減らす仕組みです。Karpenter は、Pod に合うインスタンスの種類を選んでノードを直接作ります。
例: Cluster Autoscaler、Karpenter
注意: HPA は Pod の数、Cluster Autoscaler はノードの数を変えます。
関連: HPA、スケーリング

### Helm
別名: チャート
読み: ヘルム
試験: K8s
要約: Kubernetes のマニフェストを、チャートとしてまとめて配り、入れる道具です。
Kubernetes のマニフェストを、値で変えられるひな形(チャート)にまとめて配る道具です。`helm install` で入れ、`helm upgrade`、`helm rollback` で更新や戻しをします。
例: `helm install web bitnami/nginx -f values.yaml`、`helm upgrade`、`helm rollback web 2`
注意: `helm template` で、入れずに作られるマニフェストを確かめられます。
関連: Kustomize、マニフェスト

### Kustomize
読み: カスタマイズ
試験: K8s
要約: マニフェストに、環境ごとの差分を重ねて組み立てる道具です。
元のマニフェスト(base)に、環境ごとの差分(overlay)を重ねて組み立てる道具です。`kubectl apply -k` で使えます。
例: `kubectl apply -k overlays/prod`、`kustomization.yaml`
注意: テンプレートの変数を使わず、元の YAML に上書きを重ねる考え方です。
関連: Helm、マニフェスト

### CRD
別名: CustomResourceDefinition、カスタムリソース
試験: K8s
要約: Kubernetes に新しい種類のリソースを追加する仕組みです。
Kubernetes に、新しい種類のリソースを足す仕組みです。CRD を入れると、`kubectl get` などで普通のリソースと同じように扱えます。
例: `kubectl get crd`、`kubectl get certificates -A`
注意: CRD だけでは保存するだけで、処理するのはコントローラーです。
関連: オペレーター

### オペレーター
別名: Operator
試験: K8s
要約: CRD とコントローラーで、運用の手順を自動にする仕組みです。
CRD と、それを扱うコントローラーを組み合わせて、データベースなどの運用の手順(構築、バックアップ、復旧)を自動にする仕組みです。
例: データベースのオペレーター(構築、バックアップ、フェイルオーバー)、cert-manager
注意: オペレーターの不具合はクラスタ全体に影響するので、版と権限を管理します。
関連: CRD

### GitOps
別名: Argo CD、Flux
読み: ギットオプス
試験: K8s
要約: Git に書いた状態を正として、クラスタを自動で合わせる運用の方法です。
クラスタのあるべき状態を Git に置き、クラスタの中のツール(Argo CD、Flux)が Git と同じ状態に合わせ続ける運用です。変更はプルリクエストで行い、手作業の変更(ドリフト)は自動で戻せます。
例: Argo CD、Flux
注意: クラスタを手で変えても、Git の状態に戻されます。変更は Git から行います。
関連: Git、ドリフト、CI/CD

### OpenCost
別名: Kubecost
試験: K8s
要約: Kubernetes の費用を、Namespace やチームごとに見えるようにする道具です。
Kubernetes の費用を、Namespace や Deployment ごとに分けて見えるようにする道具です。requests と使用量から費用を割り振ります。
例: OpenCost、Kubecost
注意: 費用は requests から割り振るので、requests が大きすぎると無駄が見えます。
関連: requests、コストの最適化

### Argo Rollouts
読み: アルゴロールアウツ
試験: K8s
要約: カナリアやブルーグリーンなどの配布を、Kubernetes で実現するコントローラーです。
Deployment の代わりに `Rollout` リソースを使い、段階的に切り替えます。
例: 最初の 10% だけ新しい版にして、様子を見てから増やします。
注意: Kubernetes に標準で入っているものではありません。
関連: カナリアリリース、Deployment

### External Secrets Operator
試験: K8s
要約: 外の秘密情報の置き場から、Kubernetes の Secret を作るオペレーターです。
AWS の Secrets Manager などと連携し、値を Git に置かなくて済みます。
例: Secrets Manager の値を、Secret として同期します。
注意: Sealed Secrets は暗号化して Git に置き、これは外の置き場から読みます。
関連: Secret、Sealed Secrets

### HPA の behavior
別名: stabilizationWindowSeconds
試験: K8s
要約: HPA が、増減をどれだけ急ぐかを決める設定です。
`autoscaling/v2` で使えます。縮小の前に待つ時間を決めて、数が上下するのを抑えます。
例: `behavior.scaleDown.stabilizationWindowSeconds: 300`
注意: 既定では、縮小は 300 秒の安定化の期間を置き、拡大は待たずに行います。
関連: HPA

### Google GKE
別名: GKE
試験: K8s
要約: Google Cloud が提供する、マネージドな Kubernetes です。
コントロールプレーンは事業者が運用します。Autopilot モードは、ノードの管理も任せる動き方です。
例: `gcloud container clusters create-auto` でクラスタを作れます。
注意: 既定では版が自動で更新されるので、メンテナンスの時間帯を決めておきます。
関連: EKS、Kubernetes

### Azure AKS
別名: AKS
試験: K8s
要約: Microsoft Azure が提供する、マネージドな Kubernetes です。
コントロールプレーンは事業者が運用します。
例: `az aks create` でクラスタを作れます。
注意: 版の更新を自動にするかどうかは、クラスタの設定で選びます。
関連: EKS、Kubernetes

### VPC CNI
別名: Amazon VPC CNI
試験: K8s
要約: EKS で、Pod に VPC の IP アドレスを直接割り当てる CNI プラグインです。
Pod が VPC の中で、直接つながります。サブネットの IP アドレスが足りなくならないよう注意します。
例: Pod の IP が、ノードと同じ VPC のサブネットから払い出されます。
注意: IP アドレスの数に限りがあります。
関連: EKS、CNI プラグイン
