FROM eclipse-temurin:21-jdk-alpine
RUN rm -rf /sbin/apk /etc/apk /lib/apk
COPY Harness.java ListNode.java TreeNode.java run.sh /runner/
RUN javac -d /runner/classes /runner/*.java
USER 65534:65534
WORKDIR /work
ENTRYPOINT ["sh", "/runner/run.sh"]
