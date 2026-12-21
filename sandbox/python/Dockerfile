FROM python:3.13-alpine
# Learner code needs no package manager, so remove the ones that ship.
RUN rm -rf /usr/local/lib/python3.13/ensurepip /usr/local/lib/python3.13/site-packages/pip* /usr/local/bin/pip* /sbin/apk
COPY main.py run.sh /runner/
USER 65534:65534
WORKDIR /work
ENTRYPOINT ["sh", "/runner/run.sh"]
