#!/bin/bash
set -euo pipefail
cd /home/centos/potolki47.ru
test "$(id -u)" = 0
test -f public/index.html
python3 -B .ops/test.py
template=/home/centos/PotolkiPiter/deploy/nginx/templates/potolki47.conf.template
container=potolkipiter-nginx-1
conf=/etc/nginx/conf.d/potolki47.conf
saved=$(mktemp -d /root/potolki47-nginx.XXXXXX)
cp -p "$template" "$saved/template"
docker exec "$container" cat "$conf" > "$saved/current"
echo "nginx backup $saved"
install -d -m 755 /opt/potolki47
install -m 644 .ops/api.py .ops/setup.py /opt/potolki47/
install -m 644 .ops/potolki47.{socket,service} /etc/systemd/system/
install -d -m 755 .runtime
if command -v selinuxenabled >/dev/null && selinuxenabled; then
    rule='/home/centos/potolki47\.ru/\.runtime(/.*)?'
    if ! semanage fcontext -l -C | grep -F "$rule" >/dev/null; then
        semanage fcontext -a -t var_run_t "$rule"
    fi
    restorecon -v .runtime
fi
systemctl daemon-reload
systemctl enable --now potolki47.socket
systemctl restart potolki47.service
curl -fsS --unix-socket "$PWD/.runtime/api.sock" http://localhost/api/config
rollback() {
    cat "$saved/template" > "$template"
    docker exec -i "$container" sh -c 'cat > /etc/nginx/conf.d/potolki47.conf' < "$saved/current"
    docker exec "$container" nginx -t && docker exec "$container" nginx -s reload
}
trap rollback ERR
cat .ops/potolki47.conf.template > "$template"
docker exec -i "$container" sh -c 'cat > /etc/nginx/conf.d/potolki47.conf' < "$template"
docker exec "$container" nginx -t
docker exec "$container" nginx -s reload
sleep 2
docker exec "$container" wget -qO- --no-check-certificate --header='Host: potolki47.ru' https://127.0.0.1/api/config | grep enabled
trap - ERR
