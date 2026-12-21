FROM node:24-alpine
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /opt/yarn* /sbin/apk
COPY main.cjs run.sh /runner/
USER 65534:65534
WORKDIR /work
ENTRYPOINT ["sh", "/runner/run.sh"]
