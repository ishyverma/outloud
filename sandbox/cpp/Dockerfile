FROM alpine:3.22
RUN apk add --no-cache g++ && rm -rf /sbin/apk /etc/apk /lib/apk
COPY harness.hpp run.sh /runner/
# A precompiled header removes over a second from every compile.
RUN g++ -std=c++20 -O2 -w -x c++-header /runner/harness.hpp -o /runner/harness.hpp.gch
USER 65534:65534
WORKDIR /work
ENTRYPOINT ["sh", "/runner/run.sh"]
